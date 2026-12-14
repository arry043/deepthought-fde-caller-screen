import React from 'react';

export default function SummaryScreen({ call, stages, entryFor, onNew, onShowPast }) {
  return (
    <section className="screen screen-summary" aria-label="Call summary">
      <p className="eyebrow">Call complete</p>
      <h1>{call.finalOutcome || 'Call logged'}</h1>
      <p className="lede">{call.prospectName} · {call.company}
        {call.phone && <> · <a href={`tel:${call.phone}`}>{call.phone}</a></>}</p>
      <div className="summary-grid">
        <div className="summary-main">
          <h2>Summary</h2>
          <pre className="summary-text">{call.summary}</pre>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={onNew}>New call →</button>
            <button type="button" className="btn btn-secondary" onClick={onShowPast}>Past calls</button>
          </div>
        </div>
        <div className="summary-stages">
          <h2>Stage by stage</h2>
          <ol>
            {stages.map(s => {
              const e = entryFor(s.id);
              return (
                <li key={s.id} className={e?.outcome ? 'is-done' : ''}>
                  <span className="mono">{String(s.n).padStart(2, '0')}</span>
                  <div>
                    <strong>{s.title}</strong>
                    <span>{e?.outcome || 'Not reached'}</span>
                    {e?.prospectWords && <em>“{e.prospectWords}”</em>}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
