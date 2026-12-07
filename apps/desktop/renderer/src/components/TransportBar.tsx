import React from 'react';
import { PresentationStateDto } from '@scripture-studio/shared-types';
import { MaterialIcon } from './MaterialIcon.js';

interface TransportBarProps {
  state: PresentationStateDto | null;
  onTakeLive: () => void;
  onNextVerse: () => void;
  onPrevVerse: () => void;
  onFreezeToggle: () => void;
  onHideToggle: () => void;
}

export default function TransportBar({
  state,
  onTakeLive,
  onNextVerse,
  onPrevVerse,
  onFreezeToggle,
  onHideToggle,
}: TransportBarProps): React.JSX.Element {
  const slide = state?.previewSlide || state?.liveSlide;
  const isFrozen = state?.isFrozen || false;
  const isVisible = state?.isVisible !== false;

  return (
    <footer
      style={{
        height: '54px',
        flexShrink: 0,
        backgroundColor: 'var(--bg-panel)',
        borderTop: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 1rem',
        gap: '0.75rem',
      }}
    >
      {/* Left: Compact Hotkey Reference */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.76rem',
          color: 'var(--text-dim)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
        }}
      >
        <span>Hotkeys:</span>
        <span style={{ color: '#60A5FA', fontWeight: 600 }}><b>← / →</b> Verse</span>
        <span>•</span>
        <span style={{ color: 'var(--text-muted)' }}><b>Esc</b>: Close Output</span>
      </div>

      {/* Center: Broadcast & Verse Transport Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
        <button
          type="button"
          className="btn-secondary"
          style={{
            padding: '0.42rem 0.75rem',
            fontSize: '0.8rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            opacity: !slide ? 0.45 : 1,
            cursor: !slide ? 'not-allowed' : 'pointer',
          }}
          onClick={onPrevVerse}
          disabled={!slide}
          title={slide ? 'Previous Verse (Arrow Left / Arrow Up / PageUp)' : 'No scripture staged'}
        >
          <MaterialIcon name="chevron_left" size={17} />
          <span>Prev (←)</span>
        </button>

        <button
          type="button"
          className="btn-secondary"
          style={{
            padding: '0.42rem 0.75rem',
            fontSize: '0.8rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            opacity: !slide ? 0.45 : 1,
            cursor: !slide ? 'not-allowed' : 'pointer',
          }}
          onClick={onNextVerse}
          disabled={!slide}
          title={slide ? 'Next Verse (Arrow Right / Arrow Down / PageDown / Space)' : 'No scripture staged'}
        >
          <span>Next (→)</span>
          <MaterialIcon name="chevron_right" size={17} />
        </button>

        <button
          type="button"
          className={`btn-freeze ${isFrozen ? 'active' : ''}`}
          onClick={onFreezeToggle}
          style={{
            padding: '0.42rem 0.75rem',
            fontSize: '0.8rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            cursor: 'pointer',
            borderRadius: '6px',
          }}
          title="Freeze display on current frame (F9)"
        >
          <MaterialIcon name="ac_unit" size={16} />
          <span>{isFrozen ? 'UNFREEZE (F9)' : 'FREEZE (F9)'}</span>
        </button>

        <button
          type="button"
          className={!isVisible ? 'btn-primary' : 'btn-secondary'}
          onClick={onHideToggle}
          style={{
            padding: '0.42rem 0.75rem',
            fontSize: '0.8rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            backgroundColor: !isVisible ? '#D97706' : undefined,
            borderColor: !isVisible ? '#F59E0B' : undefined,
            color: !isVisible ? '#FFFFFF' : undefined,
            boxShadow: !isVisible ? '0 0 10px rgba(245, 158, 11, 0.4)' : undefined,
            cursor: 'pointer',
            borderRadius: '6px',
          }}
          title={isVisible ? 'Hide output screen to black (F10)' : 'Unhide output screen back to live (F10)'}
        >
          <MaterialIcon name={isVisible ? 'visibility_off' : 'visibility'} size={16} />
          <span>{isVisible ? 'HIDE (F10)' : 'UNHIDE (F10)'}</span>
        </button>

        <button
          type="button"
          className="btn-primary"
          style={{
            padding: '0.45rem 1rem',
            fontSize: '0.85rem',
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
          }}
          onClick={onTakeLive}
          disabled={!state?.previewSlide}
          title="Send staged preview slide live to output display (F12)"
        >
          <MaterialIcon name="bolt" size={18} />
          <span>TAKE LIVE (F12)</span>
        </button>
      </div>

      {/* Right: Output Mode Status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', flexShrink: 0 }}>
        <span style={{ color: 'var(--text-dim)' }}>Output:</span>
        <span
          className={`badge ${state?.mode === 'LIVE'
              ? 'badge-live'
              : state?.mode === 'FROZEN'
                ? 'badge-frozen'
                : 'badge-idle'
            }`}
        >
          {state?.mode || 'OFFLINE'}
        </span>
      </div>
    </footer>
  );
}
