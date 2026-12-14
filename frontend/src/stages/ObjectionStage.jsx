import React from 'react';
import StageShell, { ListenFor } from './StageShell.jsx';

/** 06 Objection — table: what they say against the one line you answer with. */
export default function ObjectionStage(p) {
  return (
    <StageShell {...p} variant="objection">
      <table className="objection-table">
        <thead><tr><th scope="col">They say</th><th scope="col">You answer</th></tr></thead>
        <tbody>
          {(p.stage.maySay || []).map((m, i) => (
            <tr key={m}>
              <td>“{m}”</td>
              <td>{i === 0 ? p.stage.say : 'Acknowledge it, then shrink the step — report first, no commitment.'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ListenFor stage={p.stage} />
    </StageShell>
  );
}
