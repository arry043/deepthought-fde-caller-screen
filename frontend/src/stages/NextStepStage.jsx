import React from 'react';
import StageShell, { SayLine, ListenFor, MaySay } from './StageShell.jsx';

/** 07 Next step — commitment ticket: channel + named time, or it does not count. */
export default function NextStepStage(p) {
  return (
    <StageShell {...p} variant="nextstep" wordsLabel="The step they agreed to — channel and time">
      <div className="ticket">
        <div className="ticket-main"><SayLine stage={p.stage} callerName={p.callerName} /></div>
        <div className="ticket-stub">
          <span className="ticket-label">A step counts only if</span>
          <ul>
            <li>Channel is named (WhatsApp / email)</li>
            <li>Time is named by them</li>
            <li>Or a colleague is named</li>
          </ul>
        </div>
      </div>
      <div className="split split-even">
        <ListenFor stage={p.stage} />
        <MaySay stage={p.stage} />
      </div>
    </StageShell>
  );
}
