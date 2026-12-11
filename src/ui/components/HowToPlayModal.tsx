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

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13.5, color: '#D6E4FA', lineHeight: 1.42 }}>
          <div>
            <strong style={{ color: 'var(--cyan)' }}>MOMENTUM & TURBO PADS:</strong> Continuous
            movement ramps up Sprint speed (+18%). Cross diagonal glowing Turbo Pads for a +65%
            speed surge!
          </div>
          <div>
            <strong style={{ color: 'var(--xp-teal)' }}>PHASE DODGE:</strong> Dash (Space / DASH)
            through enemy bullets or critical blasts to trigger Phase Dodge — refunding Dash
            cooldown, +8 Shield & Overdrive!
          </div>
          <div>
            <strong style={{ color: '#FF6B1A' }}>VOLATILE BIG BOTS:</strong> Bulwarks and Elites
            detonate shortly after death. Clear the red danger ring before it blows or it will
            damage you!
          </div>
          <div>
            <strong style={{ color: '#34F59A' }}>HEALTH PODS & SHIELD:</strong> Green Health Pods
            deploy when HP drops below 75% — grab them before enemy bullets destroy them. Aegis
            Shield recharges out of fire.
          </div>
          <div>
            <strong style={{ color: 'var(--magenta)' }}>XP & REACTOR WARDEN:</strong> Collect cyan
            XP to unlock weapons & upgrades, then defeat Reactor Warden at 07:00.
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
