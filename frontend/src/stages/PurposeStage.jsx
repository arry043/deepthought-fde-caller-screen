import React from 'react';
import StageShell, { ListenFor, MaySay } from './StageShell.jsx';

/** 02 Purpose — the statement is the screen: full-width inverse banner. */
export default function PurposeStage(p) {
  return (
    <StageShell {...p} variant="purpose">
      <figure className="statement">
        <figcaption className="say-label">Say it in one breath</figcaption>
        <blockquote>{p.stage.say}</blockquote>
      </figure>
      <div className="split split-even">
        <ListenFor stage={p.stage} />
        <MaySay stage={p.stage} />
      </div>
    </StageShell>
  );
}
