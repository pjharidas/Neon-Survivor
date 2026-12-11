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
  choices,
  onChoose
}) => {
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
