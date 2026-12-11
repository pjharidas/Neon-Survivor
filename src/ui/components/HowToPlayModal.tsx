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

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: '#D6E4FA', lineHeight: 1.45 }}>
          <div>
            <strong style={{ color: 'var(--cyan)' }}>MOVE:</strong> Drag the left virtual joystick
            (or use WASD / Arrow keys) to kite inside The Neon Foundry.
          </div>
          <div>
            <strong style={{ color: 'var(--cyan)' }}>DASH:</strong> Tap the right DASH button (or
            press Space) for a short invulnerable burst through danger.
          </div>
          <div>
            <strong style={{ color: 'var(--xp-teal)' }}>AUTO-COMBAT:</strong> Your Pulse Bolt and
            unlocked weapons fire automatically at nearby hostiles.
          </div>
          <div>
            <strong style={{ color: 'var(--magenta)' }}>UPGRADE:</strong> Collect glowing cyan XP
            crystals to level up and choose 1 of 3 build upgrades.
          </div>
          <div>
            <strong style={{ color: 'var(--orange)' }}>REACTOR WARDEN:</strong> Survive escalating
            waves until the boss arrives at 07:00. Watch orange/red floor telegraphs and destroy the
            Warden to win.
          </div>
        </div>

        <button
          type="button"
          data-testid="how-to-play-close-button"
          className="btn-cyber btn-cyber-primary chamfer-sm"
          style={{ width: '100%', marginTop: 16 }}
          onClick={onClose}
        >
          UNDERSTOOD
        </button>
      </div>
    </div>
  );
};
