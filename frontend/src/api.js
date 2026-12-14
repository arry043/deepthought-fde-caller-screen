import { STAGES } from './stages-data.js';

const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

/**
 * API client. When VITE_API_URL is set (Render backend deployed) it calls the
 * real API. Without it — e.g. frontend-only Vercel deploy — it runs the same
 * contract locally (localStorage), so the caller screen never breaks on a
 * missing backend. Any network/shape failure also falls back locally.
 */
export async function api(path, opts = {}) {
  if (API) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 60000); // Render cold start
      const res = await fetch(`${API}${path}`, {
        headers: { 'Content-Type': 'application/json' }, ...opts, signal: ctrl.signal,
      }).finally(() => clearTimeout(timer));
      const data = await res.json().catch(() => null);
      if (res.ok && data && typeof data === 'object') return data;
      if (res.status >= 400 && res.status < 500 && data?.error) throw new Error(data.error);
    } catch (e) {
      if (e.message && !/fetch|abort|network/i.test(e.message)) throw e;
      // fall through to local mode
    }
  }
  return localApi(path, opts);
}

// ---- Local fallback: same shapes as backend/src/app.js ----
const KEY = 'caller-screen-calls';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const save = calls => { try { localStorage.setItem(KEY, JSON.stringify(calls)); } catch { /* private mode */ } };
const progress = (entries = []) => {
  const done = new Set(entries.filter(e => e?.outcome).map(e => e.stageId));
  const completed = STAGES.filter(s => done.has(s.id)).length;
  return { completed, total: STAGES.length, percent: Math.round(100 * completed / STAGES.length) };
};
const present = call => ({ ...call, progress: progress(call.stageEntries) });

function localApi(path, opts) {
  const method = (opts.method || 'GET').toUpperCase();
  const body = opts.body ? JSON.parse(opts.body) : {};
  const [pathname] = path.split('?');
  const calls = load();

  if (pathname === '/api/stages') return { stages: STAGES };
  if (pathname === '/api/calls' && method === 'GET') return { calls: calls.map(present) };
  if (pathname === '/api/calls' && method === 'POST') {
    if (!body.prospectName?.trim() || !body.company?.trim())
      throw new Error('Prospect name and company are required.');
    const call = {
      id: crypto.randomUUID(), prospectName: body.prospectName.trim(), company: body.company.trim(),
      phone: body.phone || '', industry: body.industry || '', callerName: body.callerName || '',
      status: 'in_progress', stageEntries: [], summary: '', finalOutcome: '',
      createdAt: new Date().toISOString(),
    };
    calls.unshift(call); save(calls);
    return { call: present(call) };
  }
  const m = pathname.match(/^\/api\/calls\/([^/]+)(\/(stages|suggest|complete))?$/);
  if (m) {
    const call = calls.find(c => c.id === m[1]);
    if (!call) throw new Error('call not found');
    if (!m[3]) return { call: present(call) };
    if (m[3] === 'stages') {
      call.stageEntries = call.stageEntries.filter(e => e.stageId !== body.stageId);
      call.stageEntries.push({ stageId: body.stageId, outcome: body.outcome || '',
        prospectWords: body.prospectWords || '', at: new Date().toISOString() });
      call.stageEntries.sort((a, b) =>
        STAGES.findIndex(s => s.id === a.stageId) - STAGES.findIndex(s => s.id === b.stageId));
      save(calls); return { call: present(call) };
    }
    if (m[3] === 'suggest') {
      const idx = STAGES.findIndex(s => s.id === body.stageId);
      const next = STAGES[Math.min(idx + 1, STAGES.length - 1)];
      const words = (body.prospectWords || '').trim();
      return { suggestion: {
        nextLine: (words ? `Aapne kaha — “${words}”. ` : '') + next.say.replace('{caller}', call.callerName || 'main'),
        listenFor: next.listenFor, source: 'rules',
      } };
    }
    if (m[3] === 'complete') {
      call.status = 'completed';
      call.finalOutcome = call.stageEntries.find(e => e.stageId === 'close')?.outcome || 'Closed — no';
      const lines = call.stageEntries.filter(e => e.outcome).map(e => {
        const s = STAGES.find(x => x.id === e.stageId);
        return `${s.n}. ${s.title}: ${e.outcome}${e.prospectWords ? ` — “${e.prospectWords}”` : ''}`;
      });
      call.summary = `Call with ${call.prospectName} (${call.company}). Outcome: ${call.finalOutcome}.\n${lines.join('\n')}`;
      save(calls); return { call: present(call), summarySource: 'rules' };
    }
  }
  throw new Error(`request failed (404)`);
}
