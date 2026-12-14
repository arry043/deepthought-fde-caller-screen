import React from 'react';
import StageShell, { SayLine, ListenFor, MaySay } from './StageShell.jsx';

/** 03 Permission — a decision fork: yes now / named time / clear no. */
export default function PermissionStage(p) {
  return (
    <StageShell {...p} variant="permission" outcomeLayout="fork">
      <SayLine stage={p.stage} callerName={p.callerName} />
      <p className="fork-note">Talking without answering is not a yes. Leave with one of the four outcomes below — nothing in between.</p>
      <div className="split split-even">
        <ListenFor stage={p.stage} />
        <MaySay stage={p.stage} />
      </div>
    </StageShell>
  );
}
