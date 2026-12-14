import React from 'react';
import OutcomeGrid from '../components/OutcomeGrid.jsx';
import WordsCapture from '../components/WordsCapture.jsx';

/**
 * Shared chrome for every stage slide. Layout identity comes from the
 * per-stage component (children + variant), tokens stay Carbon throughout.
 */
export default function StageShell({ stage, total, variant, outcomeLayout = 'grid', wordsVariant = 'standard',
  wordsLabel, selected, words, busy, completed, onTap, onWords, children }) {
  return (
    <article className={`stage stage-${variant}`} aria-label={`Stage ${stage.n} of ${total}: ${stage.title}`}>
      <header className="stage-head">
        <span className="stage-no">{String(stage.n).padStart(2, '0')}<span className="stage-of"> / {String(total).padStart(2, '0')}</span></span>
        <div>
          <h2 className="stage-title">{stage.title}</h2>
          <p className="stage-goal">{stage.goal}</p>
        </div>
      </header>
      {children}
      <OutcomeGrid stage={stage} selected={selected} disabled={busy || completed} onTap={onTap} layout={outcomeLayout} />
      <WordsCapture value={words} onChange={onWords} disabled={completed} variant={wordsVariant} label={wordsLabel} />
    </article>
  );
}

export function SayLine({ stage, callerName }) {
  const line = stage.say.replace('{caller}', callerName || '…');
  return (
    <figure className="say">
      <figcaption className="say-label">Say</figcaption>
      <blockquote>{line}</blockquote>
    </figure>
  );
}

export function ListenFor({ stage }) {
  return <p className="listen"><span className="listen-label">Listen for</span>{stage.listenFor}</p>;
}

export function MaySay({ stage }) {
  if (!stage.maySay?.length) return null;
  return (
    <div className="maysay">
      <span className="maysay-label">They may say</span>
      <ul>{stage.maySay.map(m => <li key={m}>“{m}”</li>)}</ul>
    </div>
  );
}
