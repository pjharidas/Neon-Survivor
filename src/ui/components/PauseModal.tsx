import React, { useState } from 'react';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onOpenSettings,
  onMainMenu
}) => {
  const [confirmAction, setConfirmAction] = useState<'restart' | 'menu' | null>(null);

  return (
    <div className="modal-backdrop" data-testid="pause-modal">
      <div className="modal-card neon-panel chamfer">
        <h2
          style={{
            margin: '0 0 14px 0',
            fontSize: 22,
            letterSpacing: '0.14em',
            color: 'var(--cyan)',
            textAlign: 'center'
          }}
        >
          PAUSED
        </h2>

        {confirmAction ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ textAlign: 'center', fontSize: 14, color: '#D7E5FF' }}>
              {confirmAction === 'restart'
                ? 'Restart run and discard current progress?'
                : 'Abandon current run and return to Main Menu?'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="btn-cyber btn-cyber-ghost chamfer-sm"
                onClick={() => setConfirmAction(null)}
              >
                CANCEL
              </button>
              <button
                type="button"
                data-testid={
                  confirmAction === 'restart' ? 'confirm-restart-button' : 'confirm-menu-button'
                }
                className="btn-cyber btn-cyber-danger chamfer-sm"
                onClick={() => {
                  const action = confirmAction;
                  setConfirmAction(null);
                  if (action === 'restart') onRestart();
                  else onMainMenu();
                }}
              >
                CONFIRM
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              data-testid="resume-button"
              className="btn-cyber btn-cyber-primary chamfer-sm"
              onClick={onResume}
            >
              RESUME
            </button>
            <button
              type="button"
              data-testid="pause-settings-button"
              className="btn-cyber chamfer-sm"
              onClick={onOpenSettings}
            >
              SETTINGS
            </button>
            <button
              type="button"
              data-testid="pause-restart-button"
              className="btn-cyber btn-cyber-magenta chamfer-sm"
              onClick={() => setConfirmAction('restart')}
            >
              RESTART RUN
            </button>
            <button
              type="button"
              data-testid="pause-menu-button"
              className="btn-cyber btn-cyber-ghost chamfer-sm"
              onClick={() => setConfirmAction('menu')}
            >
              MAIN MENU
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
