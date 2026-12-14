import React from 'react';
import StageShell, { SayLine, ListenFor, MaySay } from './StageShell.jsx';

/** 04 Their business — notebook page: their description, ruled lines, no pitch. */
export default function TheirBusinessStage(p) {
  return (
    <StageShell {...p} variant="business" wordsVariant="notebook" wordsLabel="Their business, in their words">
      <SayLine stage={p.stage} callerName={p.callerName} />
      <div className="split split-even">
        <ListenFor stage={p.stage} />
        <MaySay stage={p.stage} />
      </div>
    </StageShell>
  );
}
