import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';
import TopBar from './components/TopBar.jsx';
import StartScreen from './components/StartScreen.jsx';
import CallScreen from './components/CallScreen.jsx';
import SummaryScreen from './components/SummaryScreen.jsx';
import PastCallsScreen from './components/PastCallsScreen.jsx';

/**
 * Screens: start -> call (8 stage slides) -> summary; past calls separate.
 * API contract unchanged: /api/stages, /api/calls CRUD, /suggest, /complete.
 */
export default function App() {
  const [screen, setScreen] = useState('start');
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

  // When switching slide, preload that stage's captured prospect words.
  useEffect(() => { if (stage) setWords(entryFor(stage.id)?.prospectWords || ''); },
    [stageIdx, call?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Arrow keys move between slides while on a live call (not while typing).
  useEffect(() => {
    if (screen !== 'call') return;
    const onKey = e => {
      if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      if (e.key === 'ArrowRight') setStageIdx(i => Math.min(stages.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setStageIdx(i => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, stages.length]);

  async function startCall(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const { call: created } = await api('/api/calls', { method: 'POST', body: JSON.stringify(form) });
      setCall(created); setStageIdx(0); setSuggestion(null); setWords(''); setScreen('call');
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

  // Tap outcome = save + ask coach + slide to next stage. One thumb, no typing.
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
      setCall(done); refreshPast(); setScreen('summary');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  function openPast(c) {
    setCall(c); setStageIdx(0); setSuggestion(null);
    setScreen(c.status === 'completed' ? 'summary' : 'call');
  }

  function newCall() {
    setCall(null); setStageIdx(0); setSuggestion(null); setWords(''); setScreen('start');
  }

  const progress = useMemo(() => call?.progress ?? { completed: 0, total: 8, percent: 0 }, [call]);

  return (
    <div className="app">
      <TopBar screen={screen} call={call} onNavigate={s => { if (s === 'start') newCall(); else setScreen(s); }} />
      {error && <div className="error" role="alert">{error}</div>}
      <main className="main">
        {screen === 'start' && (
          <StartScreen form={form} setForm={setForm} busy={busy} onStart={startCall}
            pastCount={past.length} onShowPast={() => setScreen('past')} />
        )}
        {screen === 'call' && call && stages.length > 0 && (
          <CallScreen call={call} stages={stages} stageIdx={stageIdx} setStageIdx={setStageIdx}
            progress={progress} entryFor={entryFor} words={words} busy={busy} suggestion={suggestion}
            onTap={tapOutcome} onWords={onWords} onAskCoach={askCoach} onComplete={completeCall} />
        )}
        {screen === 'summary' && call && (
          <SummaryScreen call={call} stages={stages} entryFor={entryFor}
            onNew={newCall} onShowPast={() => setScreen('past')} />
        )}
        {screen === 'past' && (
          <PastCallsScreen past={past} onOpen={openPast} onNew={newCall} />
        )}
      </main>
      <footer className="footer">
        <span>Caller Screen — 8 stages, their words, one dated next step.</span>
        <span className="mono">Design: IBM Carbon (getdesign.md) · frontend/DESIGN.md</span>
      </footer>
    </div>
  );
}
