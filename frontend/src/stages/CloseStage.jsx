import React from 'react';
import StageShell, { SayLine, ListenFor, MaySay } from './StageShell.jsx';

/** 08 Close — closing receipt: what was decided, their stage-5 words read back. */
export default function CloseStage(p) {
  return (
    <StageShell {...p} variant="close" wordsLabel="Closing words / anything to log">
      <SayLine stage={p.stage} callerName={p.callerName} />
      <div className="receipt">
        <span className="receipt-label">Read back before you hang up</span>
        <dl>
          <div><dt>Prospect</dt><dd>{p.call?.prospectName} · {p.call?.company}</dd></div>
          <div><dt>Their need (stage 05)</dt><dd>{p.needWords?.trim() ? `“${p.needWords.trim()}”` : 'Nothing captured at stage 05 — log honestly.'}</dd></div>
          <div><dt>Next step (stage 07)</dt><dd>{p.nextStepOutcome || 'No concrete step recorded.'}</dd></div>
        </dl>
      </div>
      <div className="split split-even">
        <ListenFor stage={p.stage} />
        <MaySay stage={p.stage} />
      </div>
    </StageShell>
  );
}
