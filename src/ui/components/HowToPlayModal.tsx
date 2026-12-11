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
            <strong style={{ color: 'var(--cyan)' }}>4 PROGRESSIVE ARENAS:</strong> Clear each
            Arena’s Boss to unlock harder levels, new floor hazards, flying ships, and higher
            shard rewards.
          </div>
          <div>
            <strong style={{ color: '#34F59A' }}>THOUGHTFUL UPGRADES:</strong> Level-ups pause
            the fight so you can weigh clear Buffs &amp; Trade-offs without clutter. Tap a card
            or press 1–3!
          </div>
          <div>
            <strong style={{ color: 'var(--xp-teal)' }}>ANTI-AIR COMBAT:</strong> When ground
            bots clear, your Pulse Bolts angle upward and your auto-tracking Sky Lance blasts flying
            drones (aim directly at them for +40% bonus &amp; chain hits).
          </div>
          <div>
            <strong style={{ color: '#8B5CF6' }}>DASH &amp; JUMP:</strong> Space / DASH dodges
            bullets and restores Shield. Tab / JUMP (Arena 2+) leaps over floor beams and bots.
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
