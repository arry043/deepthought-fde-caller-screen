import React from 'react';

export default function PastCallsScreen({ past, onOpen, onNew }) {
  return (
    <section className="screen screen-past" aria-label="Past calls">
      <div className="screen-head">
        <div>
          <p className="eyebrow">Call log</p>
          <h1>Past calls</h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={onNew}>New call →</button>
      </div>
      {past.length === 0
        ? <p className="empty">No calls yet. Your first call will be logged here with its outcome and stage reached.</p>
        : (
          <table className="calls-table">
            <thead><tr>
              <th scope="col">Prospect</th><th scope="col">Outcome</th>
              <th scope="col">Stage</th><th scope="col">Date</th><th scope="col"><span className="sr-only">Open</span></th>
            </tr></thead>
            <tbody>
              {past.map(c => (
                <tr key={c.id}>
                  <td><strong>{c.prospectName}</strong><span className="cell-sub">{c.company}</span></td>
                  <td>{c.finalOutcome || c.status.replace('_', ' ')}</td>
                  <td className="mono">{c.furthestStage}/8</td>
                  <td className="mono">{new Date(c.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                  <td><button type="button" className="btn btn-tertiary btn-sm" onClick={() => onOpen(c)}>Open →</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
    </section>
  );
}
