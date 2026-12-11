import React, { useState } from 'react';
import type { GameSettings } from '../../core/types';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (partial: Partial<GameSettings>) => void;
  onResetData: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdate,
  onResetData,
  onClose
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="modal-backdrop" data-testid="settings-modal">
      <div className="modal-card neon-panel chamfer">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14
          }}
        >
          <h2 style={{ margin: 0, fontSize: 20, letterSpacing: '0.12em', color: 'var(--cyan)' }}>
            SETTINGS
          </h2>
          <button
            type="button"
            data-testid="settings-close-button"
            className="btn-cyber btn-cyber-ghost chamfer-sm"
            style={{ minHeight: 38, padding: '6px 12px', fontSize: 13 }}
            onClick={onClose}
          >
            DONE
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>MASTER VOLUME</span>
              <span className="tabular">{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              data-testid="master-volume-slider"
              className="cyber-range"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) => onUpdate({ masterVolume: Number(e.target.value) })}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>MUSIC VOLUME</span>
              <span className="tabular">{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input
              data-testid="music-volume-slider"
              className="cyber-range"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => onUpdate({ musicVolume: Number(e.target.value) })}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>SFX VOLUME</span>
              <span className="tabular">{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              data-testid="sfx-volume-slider"
              className="cyber-range"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => onUpdate({ sfxVolume: Number(e.target.value) })}
            />
          </label>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: 4
            }}
          >
            <span style={{ fontSize: 13 }}>HAPTIC FEEDBACK</span>
            <button
              type="button"
              data-testid="haptics-toggle"
              className={`btn-cyber chamfer-sm ${settings.hapticsEnabled ? 'btn-cyber-primary' : 'btn-cyber-ghost'}`}
              style={{ minHeight: 40, padding: '6px 14px', fontSize: 13 }}
              onClick={() => onUpdate({ hapticsEnabled: !settings.hapticsEnabled })}
            >
              {settings.hapticsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13 }}>GRAPHICS QUALITY</span>
            <button
              type="button"
              data-testid="quality-toggle"
              className="btn-cyber chamfer-sm"
              style={{ minHeight: 40, padding: '6px 14px', fontSize: 13 }}
              onClick={() =>
                onUpdate({ quality: settings.quality === 'high' ? 'low' : 'high' })
              }
            >
              {settings.quality.toUpperCase()}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13 }}>UPGRADE SELECTION</span>
            <button
              type="button"
              data-testid="upgrade-mode-toggle"
              className="btn-cyber chamfer-sm"
              style={{ minHeight: 38, padding: '6px 12px', fontSize: 12 }}
              onClick={() =>
                onUpdate({
                  upgradePauseMode: settings.upgradePauseMode === 'live' ? 'pause' : 'live'
                })
              }
            >
              {settings.upgradePauseMode === 'live' ? 'LIVE 5S' : 'PAUSE'}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13 }}>CONTROL LAYOUT</span>
            <button
              type="button"
              data-testid="control-layout-toggle"
              className="btn-cyber chamfer-sm"
              style={{ minHeight: 38, padding: '6px 12px', fontSize: 12 }}
              onClick={() =>
                onUpdate({
                  controlLayout: settings.controlLayout === 'standard' ? 'left_handed' : 'standard'
                })
              }
            >
              {settings.controlLayout === 'standard' ? 'STANDARD' : 'LEFT-HAND'}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13 }}>CONTROL SIZE</span>
            <button
              type="button"
              data-testid="control-scale-toggle"
              className="btn-cyber chamfer-sm"
              style={{ minHeight: 38, padding: '6px 12px', fontSize: 12 }}
              onClick={() =>
                onUpdate({
                  controlScale: settings.controlScale === 'normal' ? 'large' : 'normal'
                })
              }
            >
              {settings.controlScale.toUpperCase()}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13 }}>REDUCE CLUTTER</span>
            <button
              type="button"
              data-testid="clutter-toggle"
              className={`btn-cyber chamfer-sm ${settings.reducedVisualClutter ? 'btn-cyber-primary' : 'btn-cyber-ghost'}`}
              style={{ minHeight: 38, padding: '6px 12px', fontSize: 12 }}
              onClick={() =>
                onUpdate({ reducedVisualClutter: !settings.reducedVisualClutter })
              }
            >
              {settings.reducedVisualClutter ? 'ON' : 'OFF'}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13 }}>BATTERY SAVER</span>
            <button
              type="button"
              data-testid="battery-toggle"
              className={`btn-cyber chamfer-sm ${settings.batterySaver ? 'btn-cyber-primary' : 'btn-cyber-ghost'}`}
              style={{ minHeight: 38, padding: '6px 12px', fontSize: 12 }}
              onClick={() => onUpdate({ batterySaver: !settings.batterySaver })}
            >
              {settings.batterySaver ? 'ON' : 'OFF'}
            </button>
          </div>

          <div style={{ borderTop: '1px solid rgba(147,163,196,0.2)', paddingTop: 12 }}>
            {!confirmReset ? (
              <button
                type="button"
                data-testid="reset-data-button"
                className="btn-cyber btn-cyber-danger chamfer-sm"
                style={{ width: '100%', minHeight: 42, fontSize: 13 }}
                onClick={() => setConfirmReset(true)}
              >
                RESET LOCAL RECORDS
              </button>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  className="btn-cyber btn-cyber-ghost chamfer-sm"
                  style={{ minHeight: 42, fontSize: 13 }}
                  onClick={() => setConfirmReset(false)}
                >
                  CANCEL
                </button>
                <button
                  type="button"
                  data-testid="confirm-reset-data-button"
                  className="btn-cyber btn-cyber-danger chamfer-sm"
                  style={{ minHeight: 42, fontSize: 13 }}
                  onClick={() => {
                    onResetData();
                    setConfirmReset(false);
                  }}
                >
                  CONFIRM RESET
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
