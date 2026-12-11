import React from 'react';
import type { ArenaId, HudSnapshot } from '../../core/types';
import { ARENA_DEFINITIONS, ARENA_ORDER, getArenaDefinition } from '../../data/arenas';
import { MENU_PREMISE, PORTRAIT_PATHS } from '../../data/story';
import { NeonSurvivorLogo } from '../icons/GameIcons';

interface MainMenuProps {
  snapshot: HudSnapshot;
  onPlay: () => void;
  onSelectArena: (id: ArenaId) => void;
  onOpenArmory: () => void;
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
  onSelectArena,
  onOpenArmory,
  onOpenHowToPlay,
  onOpenSettings
}) => {
  const activeArena = getArenaDefinition(snapshot.selectedArena);

  return (
    <div className="main-menu-shell">
      <div className="main-menu-brand">
        <NeonSurvivorLogo />
        <div className="menu-story-pill chamfer-sm">
          <img
            src={PORTRAIT_PATHS.kai_rookie}
            alt="Kai"
            className="menu-story-avatar"
          />
          <div className="menu-story-copy">
            <span className="menu-story-tag">KAI // LOWER CITY</span>
            <span className="menu-story-text">{MENU_PREMISE}</span>
          </div>
        </div>
      </div>

      <div className="main-menu-actions">
        {/* 4-Arena Progression Strip */}
        <div className="arena-selector-box neon-panel chamfer-sm">
          <div className="arena-grid">
            {ARENA_ORDER.map((id) => {
              const def = ARENA_DEFINITIONS[id];
              const unlocked = snapshot.unlockedArenas.includes(id);
              const selected = snapshot.selectedArena === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`arena-card-${id}`}
                  disabled={!unlocked}
                  className={`arena-tile chamfer-sm${selected ? ' selected' : ''}${unlocked ? '' : ' locked'}`}
                  onClick={() => onSelectArena(id)}
                >
                  <span className="arena-tile-num tabular">A{def.number}</span>
                  <span className="arena-tile-name">{def.shortName}</span>
                  <span className="arena-tile-stars">
                    {unlocked ? '★'.repeat(def.stars) : 'LOCKED'}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="arena-summary-line" data-testid="arena-selected-summary">
            <span style={{ color: 'var(--cyan)', fontWeight: 800 }}>
              {activeArena.difficultyLabel}
            </span>
            {' · '}
            {activeArena.summary}
          </div>
        </div>

        <div
          className="neon-panel chamfer-sm"
          style={{
            padding: '7px 14px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 10,
            textAlign: 'center'
          }}
        >
          <div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.12em' }}>
              BEST SCORE
            </div>
            <div
              data-testid="menu-best-score"
              className="tabular"
              style={{ fontSize: 18, fontWeight: 800, color: 'var(--cyan)' }}
            >
              {snapshot.records.bestScore.toLocaleString()}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.12em' }}>
              BEST TIME
            </div>
            <div
              data-testid="menu-best-time"
              className="tabular"
              style={{ fontSize: 18, fontWeight: 800, color: 'var(--xp-teal)' }}
            >
              {formatDuration(snapshot.records.bestTimeSeconds)}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="play-button"
          className="btn-cyber btn-cyber-primary chamfer"
          style={{ width: '100%', minHeight: 48, fontSize: 18 }}
          onClick={onPlay}
        >
          START RUN · ARENA {activeArena.number}
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <button
            type="button"
            data-testid="armory-button"
            className="btn-cyber chamfer-sm"
            style={{ minHeight: 38, padding: '6px 8px', fontSize: 12 }}
            onClick={onOpenArmory}
          >
            ARMORY
          </button>
          <button
            type="button"
            data-testid="how-to-play-button"
            className="btn-cyber chamfer-sm"
            style={{ minHeight: 38, padding: '6px 8px', fontSize: 12 }}
            onClick={onOpenHowToPlay}
          >
            GUIDE
          </button>
          <button
            type="button"
            data-testid="settings-button"
            className="btn-cyber btn-cyber-magenta chamfer-sm"
            style={{ minHeight: 38, padding: '6px 8px', fontSize: 12 }}
            onClick={onOpenSettings}
          >
            SETTINGS
          </button>
        </div>
      </div>
    </div>
  );
};
