import React from 'react';

/** One-tap stage outcomes. `layout`: grid | stack | fork — set per stage. */
export default function OutcomeGrid({ stage, selected, disabled, onTap, layout = 'grid' }) {
  return (
    <div className={`outcomes outcomes-${layout}`} role="group" aria-label={`${stage.title} outcome`}>
      {stage.outcomes.map((o, i) => (
        <button key={o} type="button" disabled={disabled}
          aria-pressed={selected === o}
          className={`outcome ${selected === o ? 'is-selected' : ''}`}
          onClick={() => onTap(o)}>
          <span className="outcome-key" aria-hidden="true">{i + 1}</span>
          <span className="outcome-label">{o}</span>
          {selected === o && <span className="outcome-check" aria-hidden="true">✓</span>}
        </button>
      ))}
    </div>
  );
}
