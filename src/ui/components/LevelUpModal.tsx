import React from 'react';
import type { UpgradeChoiceView } from '../../core/types';
import { UpgradeIcon } from '../icons/GameIcons';

interface LevelUpModalProps {
  level: number;
  pendingCount?: number;
  choices: readonly UpgradeChoiceView[];
  onChoose: (index: number) => void;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  level,
  pendingCount = 1,
  choices,
  onChoose
}) => {
  return (
    <div className="live-upgrade-dock" data-testid="level-up-modal">
      <div className="live-upgrade-header chamfer-sm">
        <span style={{ color: 'var(--cyan)', fontWeight: 800, letterSpacing: '0.1em' }}>
          LVL {level} UPGRADE
        </span>
        {pendingCount > 1 && (
          <span
            style={{
              padding: '1px 6px',
              background: 'rgba(255, 43, 214, 0.28)',
              border: '1px solid var(--magenta)',
              color: '#FFD6F7',
              fontSize: 10,
              fontWeight: 800
            }}
          >
            +{pendingCount - 1} QUEUED
          </span>
        )}
        <span style={{ fontSize: 10, color: 'var(--xp-teal)', fontWeight: 700 }}>
          TAP OR 1–3
        </span>
      </div>

      <div className="live-upgrade-row">
        {choices.map((card, idx) => (
          <button
            key={card.id}
            type="button"
            data-testid={`upgrade-card-${idx}`}
            className={`live-upgrade-card chamfer-sm ${card.rarity}`}
            onPointerDown={(e) => {
              e.stopPropagation();
            }}
            onClick={() => onChoose(idx)}
          >
            <div className="live-upgrade-card-top">
              <span className="live-key-badge">{idx + 1}</span>
              {card.isNewWeapon ? (
                <span className="live-new-badge">NEW</span>
              ) : (
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color:
                      card.rarity === 'epic'
                        ? 'var(--magenta)'
                        : card.rarity === 'rare'
                          ? 'var(--violet)'
                          : 'var(--cyan)'
                  }}
                >
                  {card.rarity}
                </span>
              )}
            </div>

            <div className="hex-badge hex-badge-sm">
              <UpgradeIcon iconKey={card.iconKey} />
            </div>

            <div className="live-upgrade-name">{card.name}</div>
            <div className="live-upgrade-desc">{card.description}</div>

            {card.statPreview && (
              <div
                className="live-upgrade-stat tabular"
                style={{
                  background: card.isNewWeapon ? 'var(--xp-teal)' : 'var(--cyan)'
                }}
              >
                {card.statPreview}
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
