import React from 'react';

/** Verbatim prospect-words capture. `variant`: standard | notebook | hero. */
export default function WordsCapture({ value, onChange, disabled, variant = 'standard', label = "Prospect's exact words" }) {
  return (
    <label className={`words words-${variant}`}>
      <span className="field-label">{label} <span className="field-note">autosaves</span></span>
      <textarea rows={variant === 'hero' ? 4 : 3} value={value} disabled={disabled}
        placeholder='Type what they actually said — e.g. "sab mere upar hi atka hai"'
        onChange={e => onChange(e.target.value)} />
    </label>
  );
}
