// LLM layer tests with injected fake fetch: success, HTTP failure, timeout-ish
// garbage, and no-key — the caller must always get a usable suggestion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggestNextLine, ruleBasedSuggestion } from '../src/lib/llm.js';

const input = { call: { prospectName: 'Owner', company: 'Acme', stageEntries: [] },
  stageId: 'objection', outcome: 'Already have team, agency or consultant', prospectWords: 'hamari team hai already' };

test('no API key -> rule coach with existing-team objection line', async () => {
  delete process.env.GEMINI_API_KEY;
  const s = await suggestNextLine(input, async () => { throw new Error('must not fetch'); });
  assert.equal(s.source, 'rules');
  assert.match(s.nextLine, /report/i);
});

test('Gemini success -> parsed suggestion, key sent as header not URL', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  let seenUrl, seenHeaders;
  const fake = async (url, opts) => {
    seenUrl = url; seenHeaders = opts.headers;
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [
      { text: JSON.stringify({ nextLine: 'Samajh sakta hoon, pehle 20 minute baat karte hain.', listenFor: 'softening tone' }) }] } }] }) };
  };
  const s = await suggestNextLine(input, fake);
  assert.equal(s.source, 'gemini');
  assert.match(s.nextLine, /20 minute/);
  assert.ok(!seenUrl.includes('test-key'), 'API key must not be in URL');
  assert.equal(seenHeaders['x-goog-api-key'], 'test-key');
  delete process.env.GEMINI_API_KEY;
});

test('Gemini 429 / garbage JSON -> degraded rule fallback, never throws', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  const s1 = await suggestNextLine(input, async () => ({ ok: false, status: 429, json: async () => ({}) }));
  assert.equal(s1.source, 'rules'); assert.equal(s1.degraded, true); assert.ok(s1.nextLine.length > 10);
  const s2 = await suggestNextLine(input, async () => ({ ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text: 'not json' }] } }] }) }));
  assert.equal(s2.source, 'rules'); assert.ok(s2.nextLine.length > 10);
  delete process.env.GEMINI_API_KEY;
});

test('rule coach mirrors prospect words and handles unknown stage', () => {
  const s = ruleBasedSuggestion({ stageId: 'their-need', prospectWords: 'order atak jaata hai', outcome: '' });
  assert.match(s.nextLine, /order atak jaata hai/);
  const s2 = ruleBasedSuggestion({ stageId: 'bogus', prospectWords: '', outcome: '' });
  assert.ok(s2.nextLine.length > 10);
});

// The rule coach's outcome keys must be the exact tap outcomes the UI sends
// (spec list, written independently of stages.js). A renamed outcome that
// silently falls through to the generic line is a live-call failure.
test('rule coach has a specific line for every brush-off outcome', () => {
  const brushOffs = [
    ['opening', 'Busy, driving or in meeting'],
    ['opening', 'Wrong person or left company'],
    ['permission', 'Send on WhatsApp first'],
    ['permission', 'Clear no'],
    ['objection', 'Send something in writing'],
    ['objection', 'Not interested or no need'],
    ['next-step', 'Vague, no concrete step'],
    ['close', 'Do not call'],
    ['close', 'Hung up or line dropped'],
  ];
  for (const [stageId, outcome] of brushOffs) {
    const s = ruleBasedSuggestion({ stageId, outcome, prospectWords: '' });
    assert.equal(s.source, 'rules', outcome);
    assert.ok(s.nextLine.length > 30, `${outcome}: expected a specific line, got: ${s.nextLine}`);
  }
  // Spot-check content, not just length: do-not-call must say respect it.
  const dnc = ruleBasedSuggestion({ stageId: 'close', outcome: 'Do not call', prospectWords: '' });
  assert.match(dnc.nextLine, /do-not-call|dobara kabhi mat/i);
});
