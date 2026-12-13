import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
async function api(path, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60000); // Render free tier cold-starts
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      headers: { 'Content-Type': 'application/json' }, ...opts, signal: ctrl.signal,
    });
  } catch (e) {
    throw new Error(e.name === 'AbortError'
      ? 'Server is waking up (free hosting cold start) — wait a few seconds and retry.'
      : 'Cannot reach the server — check connection and retry.');
  } finally { clearTimeout(timer); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `request failed (${res.status})`);
  return data;
}

export default function App() {
  const [stages, setStages] = useState([]);
  const [call, setCall] = useState(null);
  const [stageIdx, setStageIdx] = useState(0);
  const [words, setWords] = useState('');
  const [suggestion, setSuggestion] = useState(null);
  const [past, setPast] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ prospectName: '', company: '', phone: '', industry: '', callerName: '' });
  const saveTimer = useRef(null);

  const refreshPast = useCallback(async () => {
    try { const { calls } = await api('/api/calls?limit=30'); setPast(calls); } catch { /* list is non-critical */ }
  }, []);

  useEffect(() => {
    api('/api/stages').then(d => setStages(d.stages)).catch(e => setError(e.message));
    refreshPast();
  }, [refreshPast]);

  const stage = stages[stageIdx];
  const entryFor = useCallback(
    id => call?.stageEntries?.find(e => e.stageId === id), [call]);

  // When switching stage, preload that stage's captured prospect words.
  useEffect(() => { if (stage) setWords(entryFor(stage.id)?.prospectWords || ''); },
    [stageIdx, call?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function startCall(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const { call: created } = await api('/api/calls', { method: 'POST', body: JSON.stringify(form) });
      setCall(created); setStageIdx(0); setSuggestion(null); setWords('');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  async function saveEntry(outcome, wordsOverride) {
    if (!call || !stage) return;
    const { call: updated } = await api(`/api/calls/${call.id}/stages`, {
      method: 'PUT',
      body: JSON.stringify({ stageId: stage.id, outcome: outcome ?? entryFor(stage.id)?.outcome ?? '',
        prospectWords: wordsOverride ?? words }),
    });
    setCall(updated); return updated;
  }

  // Tap outcome = save + ask coach + auto-advance. One thumb, no typing needed.
  async function tapOutcome(outcome) {
    setBusy(true); setError('');
    try {
      await saveEntry(outcome);
      const { suggestion: s } = await api(`/api/calls/${call.id}/suggest`, {
        method: 'POST', body: JSON.stringify({ stageId: stage.id, outcome, prospectWords: words }),
      });
      setSuggestion(s);
      const tappedIdx = stageIdx;
      if (tappedIdx < stages.length - 1)
        setTimeout(() => setStageIdx(i => (i === tappedIdx ? tappedIdx + 1 : i)), 650);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  // Prospect words autosave (debounced) so a dropped call never loses the quote.
  function onWords(v) {
    setWords(v);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { saveEntry(undefined, v).catch(() => {}); }, 800);
  }

  async function askCoach() {
    setBusy(true);
    try {
      await saveEntry();
      const { suggestion: s } = await api(`/api/calls/${call.id}/suggest`, {
        method: 'POST',
        body: JSON.stringify({ stageId: stage.id, outcome: entryFor(stage.id)?.outcome || '', prospectWords: words }),
      });
      setSuggestion(s);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  async function completeCall() {
    setBusy(true); setError('');
    try {
      await saveEntry();
      const { call: done } = await api(`/api/calls/${call.id}/complete`, { method: 'POST', body: '{}' });
      setCall(done); refreshPast();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  const progress = useMemo(() => call?.progress ?? { completed: 0, total: 8, percent: 0 }, [call]);

  return (
    <main className="wrap">
      <header>
        <h1>Caller Screen</h1>
        <p className="sub">8 stages · tap the outcome · capture their exact words</p>
      </header>
      {error && <div className="error" role="alert">{error}</div>}

      {!call && (
        <form className="card" onSubmit={startCall}>
          <h2>New call</h2>
          {['prospectName', 'company', 'phone', 'industry', 'callerName'].map(f => (
            <label key={f}>{f.replace(/([A-Z])/g, ' $1')}
              <input required={f === 'prospectName' || f === 'company'} value={form[f]}
                type={f === 'phone' ? 'tel' : 'text'} autoComplete="off" 
                onChange={e => setForm({ ...form, [f]: e.target.value })} />
            </label>
          ))}
          <button className="primary" disabled={busy}>{busy ? 'Starting…' : 'Start call'}</button>
        </form>
      )}

      {call && stage && (
        <section className="card">
          <div className="callhead">
            <div><strong>{call.prospectName}</strong> · {call.company}
              {call.phone && <> · <a href={`tel:${call.phone}`}>{call.phone}</a></>}</div>
            <div className="progress" aria-label={`${progress.percent}% complete`}>
              <div style={{ width: `${progress.percent}%` }} />
            </div>
            <small>{progress.completed}/8 stages · {call.status.replace('_', ' ')}</small>
          </div>

          <nav className="rail" aria-label="Call stages">
            {stages.map((s, i) => (
              <button key={s.id} className={`${i === stageIdx ? 'active' : ''} ${entryFor(s.id)?.outcome ? 'done' : ''}`}
                onClick={() => setStageIdx(i)} title={s.title}>{s.n}</button>
            ))}
          </nav>

          <h2>{stage.n}. {stage.title}</h2>
          <p className="goal">{stage.goal}</p>
          <blockquote>{stage.say}</blockquote>
          <p className="listen">👂 {stage.listenFor}</p>
          {stage.maySay && <div className="maysay"><strong>They may say:</strong><ul>{stage.maySay.map(m=><li key={m}>“{m}”</li>)}</ul></div>}
          <p className="sub">{stageIdx < stages.length-1 ? `Next: ${stages[stageIdx+1].title}` : 'Last stage'} · End call is available from any stage below.</p>

          <div className="outcomes">
            {stage.outcomes.map(o => (
              <button key={o} disabled={busy || call.status === 'completed'}
                className={entryFor(stage.id)?.outcome === o ? 'tapped' : ''}
                onClick={() => tapOutcome(o)}>{o}</button>
            ))}
          </div>

          <label>Prospect's exact words
            <textarea rows={3} value={words} disabled={call.status === 'completed'}
              placeholder='Type what they actually said — e.g. "sab mere upar hi atka hai"'
              onChange={e => onWords(e.target.value)} />
          </label>

          <div className="row">
            <button onClick={askCoach} disabled={busy || call.status === 'completed'}>💡 Coach: next line</button>
            <button onClick={() => setStageIdx(Math.max(0, stageIdx - 1))} disabled={stageIdx === 0}>← Back</button>
            <button onClick={() => setStageIdx(Math.min(stages.length - 1, stageIdx + 1))}
              disabled={stageIdx === stages.length - 1}>Next →</button>
          </div>

          {suggestion && (
            <div className="coach">
              <strong>Say:</strong> {suggestion.nextLine}
              {suggestion.listenFor && <div><strong>Listen for:</strong> {suggestion.listenFor}</div>}
              <small>{suggestion.source === 'gemini' ? 'AI coach' : 'Rule coach (LLM unavailable)'}</small>
            </div>
          )}

          {call.status !== 'completed'
            ? <button className="primary" onClick={completeCall} disabled={busy}>End call &amp; summarise</button>
            : <div className="summary"><strong>{call.finalOutcome}</strong><pre>{call.summary}</pre>
                <button className="primary" onClick={() => { setCall(null); setStageIdx(0); setSuggestion(null); setWords(''); }}>New call</button></div>}
        </section>
      )}

      <section className="card">
        <h2>Past calls</h2>
        {past.length === 0 && <p className="sub">No calls yet.</p>}
        <ul className="past">
          {past.map(c => (
            <li key={c.id}>
              <button className="link" onClick={() => { setCall(c); setStageIdx(0); }}>
                {c.prospectName} · {c.company}
              </button>
              <span>{c.finalOutcome || c.status.replace('_', ' ')} · stage {c.furthestStage}/8 ·{' '}
                {new Date(c.createdAt).toLocaleString('en-IN')}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
