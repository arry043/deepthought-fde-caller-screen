import React from 'react';
import StageShell, { SayLine, ListenFor, MaySay } from './StageShell.jsx';

/** 01 Opening — identity check: script on the left, who-picked-up checklist right. */
export default function OpeningStage(p) {
  return (
    <StageShell {...p} variant="opening" outcomeLayout="stack">
      <div className="split">
        <div><SayLine stage={p.stage} callerName={p.callerName} /><ListenFor stage={p.stage} /></div>
        <div className="checklist">
          <span className="checklist-label">First ten seconds</span>
          <ol>
            <li>Confirm the person, not the company.</li>
            <li>Name yourself and DeepThought in one breath.</li>
            <li>If it is not them, get a name — not a pitch.</li>
          </ol>
          <MaySay stage={p.stage} />
        </div>
      </div>
    </StageShell>
  );
}
