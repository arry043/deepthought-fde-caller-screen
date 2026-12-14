import React from 'react';
import StageShell, { SayLine, ListenFor, MaySay } from './StageShell.jsx';

/** 05 Their need — hero quote capture; this box is carried into the close. */
export default function TheirNeedStage(p) {
  return (
    <StageShell {...p} variant="need" wordsVariant="hero" wordsLabel="Their need — exact words, not your summary">
      <SayLine stage={p.stage} callerName={p.callerName} />
      {p.words?.trim()
        ? <p className="hero-quote" aria-live="polite">“{p.words.trim()}”</p>
        : <p className="hero-quote is-empty">Their words will appear here, large enough to read back at the close.</p>}
      <div className="split split-even">
        <ListenFor stage={p.stage} />
        <MaySay stage={p.stage} />
      </div>
    </StageShell>
  );
}
