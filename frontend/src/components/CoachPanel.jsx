import React from 'react';

export default function CoachPanel({ suggestion, busy, disabled, onAsk }) {
  return (
    <aside className="coach" aria-live="polite">
      <div className="coach-head">
        <span className="coach-title">Coach — next line</span>
        <button type="button" className="btn btn-tertiary btn-sm" onClick={onAsk} disabled={busy || disabled}>
          {busy ? 'Thinking…' : suggestion ? 'Ask again' : 'Ask coach'}
        </button>
      </div>
      {suggestion ? (
        <>
          <p className="coach-line">“{suggestion.nextLine}”</p>
          {suggestion.listenFor && <p className="coach-listen"><strong>Listen for:</strong> {suggestion.listenFor}</p>}
          <p className="coach-source">{suggestion.source === 'gemini' ? 'AI coach (Gemini)' : 'Rule coach — LLM unavailable, call never blocks'}</p>
        </>
      ) : (
        <p className="coach-empty">Tap an outcome and the coach drafts your next line here. You can also ask before tapping.</p>
      )}
    </aside>
  );
}
