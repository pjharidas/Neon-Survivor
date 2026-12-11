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
            <strong style={{ color: 'var(--cyan)' }}>MOVE & DASH:</strong> Drag the left joystick
            (or WASD) and tap DASH (Space) for an invulnerable shockwave burst.
          </div>
          <div>
            <strong style={{ color: 'var(--xp-teal)' }}>CYAN XP & UPGRADES:</strong> Collect cyan
            XP crystals from defeated bots to fill your XP bar, level up, and unlock powerful new
            weapons & overcharges.
          </div>
          <div>
            <strong style={{ color: '#34F59A' }}>SCATTERED HEALTH PODS:</strong> Grab glowing
            green Health Pods around the arena (+25 HP & +5 Max HP) before enemy bullets shoot and
            destroy them!
          </div>
          <div>
            <strong style={{ color: '#A5B4FC' }}>AEGIS SHIELD & OVERDRIVE:</strong> Your Energy
            Shield automatically recharges over time when out of fire. Reach 15-kill streaks to
            trigger Overdrive (+35% fire rate).
          </div>
          <div>
            <strong style={{ color: 'var(--orange)' }}>REACTOR WARDEN:</strong> Survive until
            07:00, dodge orange/red floor telegraphs, and defeat the boss to win.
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
