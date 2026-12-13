// Independent API tests: expectations are written from the product spec,
// not derived from the implementation's own constants/helpers.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { _resetMemory } from '../src/lib/store.js';

let server, base;
before(async () => {
  delete process.env.GEMINI_API_KEY; // force deterministic fallback path
  _resetMemory();
  server = createApp().listen(0);
  await new Promise(r => server.on('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const j = async (path, opts = {}) => {
  const res = await fetch(base + path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  return { status: res.status, body: await res.json() };
};

test('health endpoint reports ok + fallback modes', async () => {
  const { status, body } = await j('/health');
  assert.equal(status, 200); assert.equal(body.ok, true);
  assert.equal(body.llm, 'rules-fallback');
});

test('exactly 8 stages, each with 2-4 tap outcomes and a script line', async () => {
  const { body } = await j('/api/stages');
  assert.equal(body.stages.length, 8);
  assert.deepEqual(body.stages.map(s => s.n), [1,2,3,4,5,6,7,8]);
  for (const s of body.stages) {
    assert.ok(s.outcomes.length >= 2 && s.outcomes.length <= 4, s.id);
    assert.ok(s.say.length > 20 && s.goal.length > 10 && s.listenFor.length > 10, s.id);
  }
});

test('full call lifecycle: create -> tap stages -> coach -> complete -> listed', async () => {
  const created = await j('/api/calls', { method: 'POST',
    body: JSON.stringify({ prospectName: 'Test Owner', company: 'Acme Manufacturing', industry: 'manufacturing' }) });
  assert.equal(created.status, 201);
  const id = created.body.call.id;
  assert.equal(created.body.call.progress.percent, 0);

  let r = await j(`/api/calls/${id}/stages`, { method: 'PUT',
    body: JSON.stringify({ stageId: 'opening', outcome: 'Right person', prospectWords: 'haan bolo, 2 minute hai' }) });
  assert.equal(r.status, 200);
  assert.equal(r.body.call.progress.completed, 1);
  assert.equal(r.body.call.furthestStage, 1);

  // Re-tapping the same stage corrects it instead of duplicating.
  r = await j(`/api/calls/${id}/stages`, { method: 'PUT',
    body: JSON.stringify({ stageId: 'opening', outcome: 'Busy, driving or in meeting', prospectWords: 'kal subah karo' }) });
  assert.equal(r.body.call.stageEntries.filter(e => e.stageId === 'opening').length, 1);
  assert.equal(r.body.call.stageEntries[0].prospectWords, 'kal subah karo');

  // Coach works with no LLM key (graceful fallback) and mirrors prospect words.
  const coach = await j(`/api/calls/${id}/suggest`, { method: 'POST',
    body: JSON.stringify({ stageId: 'their-need', outcome: '', prospectWords: 'sab mere upar hi atka hai' }) });
  assert.equal(coach.status, 200);
  assert.equal(coach.body.suggestion.source, 'rules');
  assert.match(coach.body.suggestion.nextLine, /sab mere upar hi atka hai/);

  const done = await j(`/api/calls/${id}/complete`, { method: 'POST',
    body: JSON.stringify({ finalOutcome: 'Callback scheduled' }) });
  assert.equal(done.status, 200);
  assert.equal(done.body.call.status, 'completed');
  assert.match(done.body.call.summary, /opening/);

  // Completed calls are immutable.
  const again = await j(`/api/calls/${id}/complete`, { method: 'POST', body: '{}' });
  assert.equal(again.status, 409);

  const list = await j('/api/calls?status=completed');
  assert.ok(list.body.calls.some(c => c.id === id));
});

test('validation: bad outcome for stage, missing fields, unknown call', async () => {
  const created = await j('/api/calls', { method: 'POST',
    body: JSON.stringify({ prospectName: 'A', company: 'B' }) });
  const id = created.body.call.id;
  const badOutcome = await j(`/api/calls/${id}/stages`, { method: 'PUT',
    body: JSON.stringify({ stageId: 'opening', outcome: 'Next step recorded' }) });
  assert.equal(badOutcome.status, 400);
  const missing = await j('/api/calls', { method: 'POST', body: JSON.stringify({ company: 'B' }) });
  assert.equal(missing.status, 400);
  const ghost = await j('/api/calls/does-not-exist');
  assert.equal(ghost.status, 404);
  const badStage = await j(`/api/calls/${id}/suggest`, { method: 'POST',
    body: JSON.stringify({ stageId: 'nope' }) });
  assert.equal(badStage.status, 400);
});

test('malformed JSON is 400 and oversized body is 413, never 500', async () => {
  const bad = await fetch(base + '/api/calls', { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: '{not json' });
  assert.equal(bad.status, 400);
  const big = await fetch(base + '/api/calls', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prospectName: 'x'.repeat(70_000), company: 'B' }) });
  assert.equal(big.status, 413);
});

test('non-UUID call id is a clean 404 on every route', async () => {
  for (const [method, path, body] of [
    ['GET', '/api/calls/not-a-uuid'],
    ['PUT', '/api/calls/not-a-uuid/stages', { stageId: 'opening', outcome: 'Right person' }],
    ['POST', '/api/calls/not-a-uuid/suggest', { stageId: 'opening' }],
    ['POST', '/api/calls/not-a-uuid/complete', {}],
  ]) {
    const r = await j(path, { method, body: body ? JSON.stringify(body) : undefined });
    assert.equal(r.status, 404, `${method} ${path}`);
  }
});

test('complete accepts a close-stage outcome; coach rejects completed calls', async () => {
  const created = await j('/api/calls', { method: 'POST',
    body: JSON.stringify({ prospectName: 'Owner', company: 'Nexus Systems' }) });
  const id = created.body.call.id;
  await j(`/api/calls/${id}/stages`, { method: 'PUT',
    body: JSON.stringify({ stageId: 'close', outcome: 'Next step recorded',
      prospectWords: 'kal 11 baje bhej do' }) });
  const done = await j(`/api/calls/${id}/complete`, { method: 'POST', body: '{}' });
  assert.equal(done.status, 200);
  assert.equal(done.body.call.finalOutcome, 'Next step recorded');
  assert.match(done.body.call.summary, /kal 11 baje/);
  const coach = await j(`/api/calls/${id}/suggest`, { method: 'POST',
    body: JSON.stringify({ stageId: 'close', outcome: 'Next step recorded' }) });
  assert.equal(coach.status, 409);
});

test('security headers present; disallowed CORS origin gets no allow header', async () => {
  const res = await fetch(base + '/health', { headers: { Origin: 'https://evil.example' } });
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('access-control-allow-origin'), null);
  const ok = await fetch(base + '/health', { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173');
});

test('list limit is capped and status filter works', async () => {
  const r = await j('/api/calls?limit=99999');
  assert.equal(r.status, 200);
  assert.ok(r.body.calls.length <= 200);
  const none = await j('/api/calls?status=bogus');
  assert.equal(none.status, 200); // unknown status ignored, not an error
});
