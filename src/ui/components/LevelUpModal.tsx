import React from 'react';
import type { UpgradeChoiceView } from '../../core/types';
import { UpgradeIcon } from '../icons/GameIcons';

interface LevelUpModalProps {
  level: number;
  pendingCount?: number;
  timeRemaining?: number;
  duration?: number;
  holdSlot?: number | null;
  holdRatio?: number;
  isPausedMode?: boolean;
  choices: readonly UpgradeChoiceView[];
  onChoose: (index: number) => void;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  level,
  pendingCount = 1,
  timeRemaining = 5,
  duration = 5,
  holdSlot = null,
  holdRatio = 0,
  isPausedMode = false,
  choices,
  onChoose
}) => {
  if (isPausedMode) {
    return (
      <div className="modal-backdrop" data-testid="level-up-modal">
        <div className="modal-card neon-panel chamfer" style={{ maxWidth: 480 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '0.1em', color: 'var(--cyan)' }}>
              LEVEL {level} UPGRADE
            </div>
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--xp-teal)' }}>
              {pendingCount > 1 ? `+${pendingCount - 1} QUEUED` : 'CHOOSE 1'}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {choices.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                data-testid={`upgrade-card-${idx}`}
                className={`upgrade-card chamfer-sm ${card.rarity}`}
                style={{ gridTemplateColumns: '1fr', gap: 6, padding: 10, textAlign: 'center' }}
                onClick={() => onChoose(idx)}
              >
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <UpgradeIcon iconKey={card.iconKey} />
                </div>
                <div style={{ fontSize: 13, fontWeight: 800 }}>{card.name}</div>
                <div style={{ fontSize: 12, fontWeight: 800, color: card.isNewWeapon ? 'var(--xp-teal)' : 'var(--cyan)' }}>
                  {card.statPreview || card.description}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const timeRatio = Math.max(0, Math.min(1, timeRemaining / Math.max(0.1, duration)));
  const urgent = timeRemaining <= 1.5;

  return (
    <div className="live-upgrade-dock" data-testid="level-up-modal">
      <div className="live-upgrade-timer-row">
        <div className="live-upgrade-timer-meta tabular">
          <span style={{ color: urgent ? '#FF6B1A' : 'var(--cyan)' }}>
            {timeRemaining.toFixed(1)}s
          </span>
          <span style={{ color: 'var(--text-muted)' }}>
            HOLD 1–3{pendingCount > 1 ? ` · L${level} +${pendingCount - 1}` : ''}
          </span>
        </div>
        <div
          className="live-upgrade-timer-track"
          data-testid="upgrade-timer-bar"
        >
          <div
            className={`live-upgrade-timer-fill${urgent ? ' urgent' : ''}`}
            style={{ width: `${timeRatio * 100}%` }}
          />
        </div>
      </div>

      <div className="live-upgrade-row">
        {choices.map((card, idx) => {
          const fillPct = holdSlot === idx ? Math.round(Math.max(0, Math.min(1, holdRatio)) * 100) : 0;
          return (
            <button
              key={card.id}
              type="button"
              tabIndex={-1}
              data-testid={`upgrade-card-${idx}`}
              className={`live-upgrade-card chamfer-sm ${card.rarity}${card.isNewWeapon ? ' new-weapon' : ''}`}
              onPointerDown={(e) => {
                if (e.pointerType === 'touch' || e.pointerType === 'pen') {
                  e.preventDefault();
                  e.stopPropagation();
                  onChoose(idx);
                }
              }}
            >
              <span
                className="live-upgrade-hold-fill"
                style={{ width: `${fillPct}%` }}
              />
              <span className="live-upgrade-key tabular">{idx + 1}</span>
              <span className="live-upgrade-icon">
                <UpgradeIcon iconKey={card.iconKey} />
              </span>
              <div className="live-upgrade-text">
                <span className="live-upgrade-name">{card.name}</span>
                <span className="live-upgrade-stat tabular">
                  {card.statPreview || card.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
