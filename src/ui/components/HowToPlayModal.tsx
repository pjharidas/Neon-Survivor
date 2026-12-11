import React from 'react';

interface HowToPlayModalProps {
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" data-testid="how-to-play-modal">
      <div className="modal-card neon-panel chamfer">
        <h2
          style={{
            margin: '0 0 12px 0',
            fontSize: 20,
            letterSpacing: '0.12em',
            color: 'var(--cyan)'
          }}
        >
          HOW TO PLAY
        </h2>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 9,
            fontSize: 13,
            color: '#D6E4FA',
            lineHeight: 1.4
          }}
        >
          <div>
            <strong style={{ color: 'var(--cyan)' }}>MANUAL AIM &amp; ARSENAL:</strong> Hold Left-Click
            (or F / mobile FIRE &amp; drag) to shoot where you aim — no auto-fire. Swap guns with
            Q, Mouse Wheel, 1–4, or the bottom rack.
          </div>
          <div>
            <strong style={{ color: '#34F59A' }}>COVER, BARRELS &amp; UPGRADES:</strong> Shield behind
            cyan bunkers, shoot orange Plasma Barrels &amp; hit emerald Supply Nodes. Level-ups pause
            the fight (tap or hold 1–3).
          </div>
          <div>
            <strong style={{ color: 'var(--xp-teal)' }}>VERTICAL LOOK &amp; ANTI-AIR:</strong> Drag
            or move mouse up/down to track flying drones; Sky Lance locks on and boosts your reach.
          </div>
          <div>
            <strong style={{ color: '#8B5CF6' }}>DASH, JUMP &amp; QUAKE:</strong> Space / DASH dodges,
            Tab / JUMP leaps hazards, and 100 kills charges Earthquake (E / QUAKE).
          </div>
        </div>

        <button
          type="button"
          data-testid="how-to-play-close-button"
          className="btn-cyber btn-cyber-primary chamfer-sm"
          style={{ width: '100%', marginTop: 14 }}
          onClick={onClose}
        >
          UNDERSTOOD
        </button>
      </div>
    </div>
  );
};
