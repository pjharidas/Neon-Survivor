import React from 'react';
import type { HudSnapshot } from '../../core/types';
import { NeonSurvivorLogo } from '../icons/GameIcons';

interface MainMenuProps {
  snapshot: HudSnapshot;
  onPlay: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  snapshot,
  onPlay,
  onOpenHowToPlay,
  onOpenSettings
}) => {
  return (
    <div className="main-menu-shell">
      <div className="main-menu-brand">
        <NeonSurvivorLogo />
        <div
          style={{
            fontSize: 12,
            letterSpacing: '0.2em',
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            textAlign: 'center'
          }}
        >
          THE NEON FOUNDRY // ARENA SURVIVAL
        </div>
      </div>

      <div className="main-menu-actions">
        <div
          className="neon-panel chamfer"
          style={{
            padding: '12px 16px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 12,
            textAlign: 'center'
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.12em' }}>
              BEST SCORE
            </div>
            <div
              data-testid="menu-best-score"
              className="tabular"
              style={{ fontSize: 22, fontWeight: 800, color: 'var(--cyan)' }}
            >
              {snapshot.records.bestScore.toLocaleString()}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.12em' }}>
              BEST TIME
            </div>
            <div
              data-testid="menu-best-time"
              className="tabular"
              style={{ fontSize: 22, fontWeight: 800, color: 'var(--xp-teal)' }}
            >
              {formatDuration(snapshot.records.bestTimeSeconds)}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="play-button"
          className="btn-cyber btn-cyber-primary chamfer"
          style={{ width: '100%', minHeight: 56, fontSize: 20 }}
          onClick={onPlay}
        >
          PLAY
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <button
            type="button"
            data-testid="how-to-play-button"
            className="btn-cyber chamfer-sm"
            onClick={onOpenHowToPlay}
          >
            HOW TO PLAY
          </button>
          <button
            type="button"
            data-testid="settings-button"
            className="btn-cyber btn-cyber-magenta chamfer-sm"
            onClick={onOpenSettings}
          >
            SETTINGS
          </button>
        </div>
      </div>
    </div>
  );
};
