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
      {pendingCount > 1 && (
        <div className="live-upgrade-queue chamfer-sm tabular">
          LVL {level} · +{pendingCount - 1}
        </div>
      )}

      <div className="live-upgrade-row">
        {choices.map((card, idx) => (
          <button
            key={card.id}
            type="button"
            data-testid={`upgrade-card-${idx}`}
            className={`live-upgrade-card chamfer-sm ${card.rarity}${card.isNewWeapon ? ' new-weapon' : ''}`}
            onPointerDown={(e) => {
              e.stopPropagation();
            }}
            onClick={() => onChoose(idx)}
          >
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
        ))}
      </div>
    </div>
  );
};
