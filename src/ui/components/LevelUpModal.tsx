import React from 'react';
import type { UpgradeDefinition } from '../../core/types';
import { UpgradeIcon } from '../icons/GameIcons';

interface LevelUpModalProps {
  level: number;
  choices: readonly UpgradeDefinition[];
  onChoose: (index: number) => void;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({ level, choices, onChoose }) => {
  return (
    <div className="modal-backdrop" data-testid="level-up-modal">
      <div className="modal-card neon-panel chamfer">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: 'var(--cyan)'
            }}
          >
            LEVEL UP
          </h2>
          <span
            className="chamfer-sm"
            style={{
              padding: '4px 10px',
              background: 'rgba(0,240,255,0.16)',
              border: '1px solid var(--cyan)',
              fontSize: 13,
              fontWeight: 800
            }}
          >
            LVL {level}
          </span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
          Select one core upgrade to continue
        </div>

        <div className="upgrade-stack">
          {choices.map((card, idx) => (
            <button
              key={card.id}
              type="button"
              data-testid={`upgrade-card-${idx}`}
              className={`upgrade-card chamfer-sm ${card.rarity}`}
              onClick={() => onChoose(idx)}
            >
              <div className="hex-badge">
                <UpgradeIcon iconKey={card.iconKey} />
              </div>
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8
                  }}
                >
                  <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: '0.06em' }}>
                    {card.name.toUpperCase()}
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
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
                </div>
                <div style={{ fontSize: 13, color: '#D3E2FA', marginTop: 4, lineHeight: 1.3 }}>
                  {card.description}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
