import React from 'react';
import { STAGE_COMPONENTS } from '../stages/index.js';
import CoachPanel from './CoachPanel.jsx';

/**
 * Live call: stages are slides on a horizontal track — one stage fills the
 * screen, tapping an outcome slides to the next. Rail + arrows + ←/→ keys
 * move manually. Coach sits in a fixed side column (below on small screens).
 */
export default function CallScreen({ call, stages, stageIdx, setStageIdx, progress, entryFor,
  words, busy, suggestion, onTap, onWords, onAskCoach, onComplete }) {
  const completed = call.status === 'completed';
  const needWords = entryFor('their-need')?.prospectWords || '';
  const nextStepOutcome = entryFor('next-step')?.outcome || '';

  return (
    <section className="screen screen-call" aria-label="Live call">
      <div className="call-bar">
        <div className="call-who">
          <strong>{call.prospectName}</strong>
          <span>{call.company}{call.industry ? ` · ${call.industry}` : ''}</span>
          {call.phone && <a href={`tel:${call.phone}`}>{call.phone}</a>}
        </div>
        <div className="call-progress">
          <span className="mono">{progress.completed}/8 stages</span>
          <div className="progress" role="progressbar" aria-valuenow={progress.percent} aria-valuemin="0" aria-valuemax="100"
            aria-label={`${progress.percent}% of stages logged`}>
            <div style={{ width: `${progress.percent}%` }} />
          </div>
          <span className="call-status">{call.status.replace('_', ' ')}</span>
        </div>
      </div>

      <nav className="rail" aria-label="Call stages">
        {stages.map((s, i) => (
          <button key={s.id} type="button" onClick={() => setStageIdx(i)}
            aria-current={i === stageIdx ? 'step' : undefined}
            className={`${i === stageIdx ? 'is-active' : ''} ${entryFor(s.id)?.outcome ? 'is-done' : ''}`}>
            <span className="rail-no">{String(s.n).padStart(2, '0')}</span>
            <span className="rail-title">{s.title}</span>
          </button>
        ))}
      </nav>

      <div className="call-body">
        <div className="slides-viewport">
          <div className="slides-track" style={{ transform: `translateX(-${stageIdx * 100}%)` }}>
            {stages.map((s, i) => {
              const Slide = STAGE_COMPONENTS[s.id];
              if (!Slide) return null;
              return (
                <div className="slide" key={s.id} aria-hidden={i !== stageIdx} inert={i !== stageIdx ? '' : undefined}>
                  <Slide stage={s} total={stages.length} call={call} callerName={call.callerName}
                    selected={entryFor(s.id)?.outcome || ''} words={i === stageIdx ? words : (entryFor(s.id)?.prospectWords || '')}
                    busy={busy} completed={completed} onTap={onTap} onWords={onWords}
                    needWords={needWords} nextStepOutcome={nextStepOutcome} />
                </div>
              );
            })}
          </div>
        </div>
        <CoachPanel suggestion={suggestion} busy={busy} disabled={completed} onAsk={onAskCoach} />
      </div>

      <div className="call-foot">
        <button type="button" className="btn btn-secondary" disabled={stageIdx === 0}
          onClick={() => setStageIdx(stageIdx - 1)}>← Back</button>
        <span className="call-foot-next">
          {stageIdx < stages.length - 1 ? `Next: ${stages[stageIdx + 1].title}` : 'Last stage'}
        </span>
        <button type="button" className="btn btn-secondary" disabled={stageIdx === stages.length - 1}
          onClick={() => setStageIdx(stageIdx + 1)}>Next →</button>
        {!completed && (
          <button type="button" className="btn btn-primary call-end" disabled={busy} onClick={onComplete}>
            End call &amp; summarise
          </button>
        )}
      </div>
    </section>
  );
}
