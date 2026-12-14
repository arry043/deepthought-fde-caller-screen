import React from 'react';

const FIELDS = [
  ['prospectName', 'Prospect name', true, 'text', 'Who you are calling'],
  ['company', 'Company', true, 'text', 'Their business'],
  ['phone', 'Phone', false, 'tel', 'Optional — shown as a tap-to-call link'],
  ['industry', 'Industry', false, 'text', 'Optional'],
  ['callerName', 'Your name (caller)', false, 'text', 'Used in the opening line'],
];

export default function StartScreen({ form, setForm, busy, onStart, pastCount, onShowPast }) {
  return (
    <section className="screen screen-start" aria-label="Start a new call">
      <div className="start-intro">
        <p className="eyebrow">Before you dial</p>
        <h1>One screen for the whole call.</h1>
        <p className="lede">Eight stages, one at a time. Tap the outcome, capture their exact
          words, and let the coach draft the next line — no typing while you talk.</p>
        <ol className="start-steps">
          <li><span>01</span>Opening</li><li><span>02</span>Purpose</li>
          <li><span>03</span>Permission</li><li><span>04</span>Their business</li>
          <li><span>05</span>Their need</li><li><span>06</span>Objection</li>
          <li><span>07</span>Next step</li><li><span>08</span>Close</li>
        </ol>
        {pastCount > 0 && (
          <button type="button" className="btn btn-tertiary" onClick={onShowPast}>
            {pastCount} past call{pastCount === 1 ? '' : 's'} on record →
          </button>
        )}
      </div>
      <form className="start-form" onSubmit={onStart}>
        <h2>New call</h2>
        {FIELDS.map(([key, label, required, type, hint]) => (
          <label key={key} className="field">
            <span className="field-label">{label}{required && <span className="required" aria-hidden="true"> *</span>}</span>
            <input required={required} type={type} autoComplete="off" value={form[key]}
              onChange={e => setForm({ ...form, [key]: e.target.value })} />
            <span className="field-hint">{hint}</span>
          </label>
        ))}
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Starting…' : 'Start call →'}
        </button>
      </form>
    </section>
  );
}
