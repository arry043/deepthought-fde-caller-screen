import React from 'react';

export default function TopBar({ screen, onNavigate, call }) {
  return (
    <header className="topbar">
      <div className="topbar-brand">
        <span className="brand-mark" aria-hidden="true" />
        <span className="brand-name">Caller Screen</span>
        <span className="brand-sub">DeepThought · cold-call console</span>
      </div>
      <nav className="topbar-nav" aria-label="Screens">
        <button type="button" className={screen === 'start' ? 'is-active' : ''} onClick={() => onNavigate('start')}>New call</button>
        <button type="button" className={screen === 'call' ? 'is-active' : ''} disabled={!call} onClick={() => onNavigate('call')}>Live call</button>
        <button type="button" className={screen === 'past' ? 'is-active' : ''} onClick={() => onNavigate('past')}>Past calls</button>
      </nav>
    </header>
  );
}
