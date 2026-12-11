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
            <strong style={{ color: 'var(--cyan)' }}>LIVE UPGRADES (5s):</strong> Upgrades appear
            live for 5 seconds without pausing. Press &amp; hold 1, 2, or 3 on keyboard (or tap on
            touch) before time runs out!
          </div>
          <div>
            <strong style={{ color: '#8B5CF6' }}>JUMP & THRUSTERS:</strong> Unlocks at Level 3 (or
            60s). Vault over small bots with Tab / JUMP; upgrade height to clear Bulwarks (never
            high-flying Sentries).
          </div>
          <div>
            <strong style={{ color: 'var(--xp-teal)' }}>SKY LANCE (ANTI-AIR):</strong> High
            Sentries ignore ground shots. Aim your movement facing cone toward them so Sky Lance
            locks and fires!
          </div>
          <div>
            <strong style={{ color: '#FF6B1A' }}>PHASE DODGE & VOLATILES:</strong> Dash (Space)
            through bullets for Shield + Overdrive. Clear red rings when big bots detonate.
          </div>
          <div>
            <strong style={{ color: '#34F59A' }}>HEALTH PODS & WARDEN:</strong> Health Pods spawn
            below 75% HP before enemy fire can break them. Beat Reactor Warden at 07:00.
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
