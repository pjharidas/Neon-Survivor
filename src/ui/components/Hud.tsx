import React, { useRef, useState } from 'react';
import type { HudSnapshot } from '../../core/types';
import { PauseIcon, WeaponIcon } from '../icons/GameIcons';
import { formatDuration } from './MainMenu';

interface HudProps {
  snapshot: HudSnapshot;
  onPause: () => void;
  onJoystickMove: (x: number, z: number) => void;
  onDash: () => void;
  onJump: () => void;
}

export const Hud: React.FC<HudProps> = ({
  snapshot,
  onPause,
  onJoystickMove,
  onDash,
  onJump
}) => {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const xpRatio = Math.max(0, Math.min(1, snapshot.xp / Math.max(1, snapshot.xpToNext)));
  const hpRatio = Math.max(0, Math.min(1, snapshot.hp / Math.max(1, snapshot.maxHp)));
  const shieldRatio = Math.max(
    0,
    Math.min(1, snapshot.shield / Math.max(1, snapshot.maxShield))
  );
  const momentumPct = Math.round(Math.max(0, Math.min(1, snapshot.momentumRatio)) * 100);

  const updateStickFromPointer = (clientX: number, clientY: number): void => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const ox = dist > 0.5 ? Math.cos(angle) * clamped : 0;
    const oy = dist > 0.5 ? Math.sin(angle) * clamped : 0;
    setKnobOffset({ x: ox, y: oy });
    onJoystickMove(ox / maxRadius, oy / maxRadius);
  };

  const resetStick = (): void => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  return (
    <div className="hud-layer" data-testid="gameplay-hud">
      {/* Top Bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <div className="hud-top-row">
          {/* Top-Left: 3 Explicit, High-Contrast Labeled Meters (HP, SHIELD, XP) */}
          <div
            className="hud-left-col neon-panel chamfer-sm"
            style={{
              padding: '7px 8px',
              minWidth: 158,
              background: 'rgba(8, 12, 24, 0.92)'
            }}
          >
            {/* Row 1: HEALTH */}
            <div
              className="stat-meter"
              style={{
                border:
                  hpRatio <= 0.3
                    ? '1.5px solid #FF2E4C'
                    : '1.5px solid rgba(52, 245, 154, 0.78)'
              }}
            >
              <div
                className="stat-meter-fill"
                style={{
                  width: `${hpRatio * 100}%`,
                  background:
                    hpRatio <= 0.3
                      ? 'linear-gradient(90deg, #DC2626, #FF2E4C)'
                      : 'linear-gradient(90deg, #059669, #34F59A)'
                }}
              />
              <span className="stat-meter-label">HP</span>
              <span data-testid="hud-hp" className="stat-meter-val tabular">
                {snapshot.hp}/{snapshot.maxHp}
              </span>
            </div>

            {/* Row 2: SHIELD */}
            <div
              className="stat-meter"
              style={{
                border: '1.5px solid rgba(0, 240, 255, 0.72)'
              }}
            >
              <div
                className="stat-meter-fill"
                style={{
                  width: `${shieldRatio * 100}%`,
                  background: snapshot.shieldRecharging
                    ? 'linear-gradient(90deg, #6366F1, #2CF2D6)'
                    : 'linear-gradient(90deg, #3B82F6, #00F0FF)'
                }}
              />
              <span className="stat-meter-label">
                {snapshot.shieldRecharging ? 'CHARGING' : 'SHIELD'}
              </span>
              <span data-testid="hud-shield" className="stat-meter-val tabular">
                {snapshot.shield}/{snapshot.maxShield}
              </span>
            </div>

            {/* Row 3: LEVEL & XP */}
            <div
              className="stat-meter"
              style={{
                border: '1.5px solid rgba(255, 43, 214, 0.78)'
              }}
            >
              <div
                className="stat-meter-fill"
                style={{
                  width: `${xpRatio * 100}%`,
                  background: 'linear-gradient(90deg, #00E5FF, #FF2BD6)'
                }}
              />
              <span data-testid="hud-level" className="stat-meter-label">
                LVL {snapshot.level} XP
              </span>
              <span data-testid="hud-xp-text" className="stat-meter-val tabular">
                {snapshot.xp}/{snapshot.xpToNext}
              </span>
            </div>

            {(snapshot.hpRegenPerSec > 0 || snapshot.emergencyShieldReady) && (
              <div style={{ display: 'flex', gap: 6, fontSize: 9, fontWeight: 800 }}>
                {snapshot.hpRegenPerSec > 0 && (
                  <span style={{ color: '#34F59A' }}>
                    +{snapshot.hpRegenPerSec.toFixed(1)} HP/s
                  </span>
                )}
                {snapshot.emergencyShieldReady && (
                  <span style={{ color: 'var(--magenta)' }}>REVIVE READY</span>
                )}
              </div>
            )}
          </div>

          {/* Top-Center: Timer, Kills/Score & Combo/Overdrive */}
          <div
            className="hud-center-col neon-panel chamfer-sm"
            style={{ padding: '7px 10px', minWidth: 92 }}
          >
            <div
              data-testid="hud-timer"
              className="tabular"
              style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.05, letterSpacing: '0.06em' }}
            >
              {formatDuration(snapshot.elapsedSeconds)}
            </div>
            <div
              data-testid="hud-score"
              className="tabular"
              style={{ fontSize: 10, color: 'var(--xp-teal)', fontWeight: 700 }}
            >
              {snapshot.kills} KILLS · {snapshot.score}
            </div>
            <div
              data-testid="hud-arena-phase"
              style={{
                fontSize: 8.5,
                fontWeight: 800,
                letterSpacing: '0.1em',
                color: 'var(--text-muted)'
              }}
            >
              {snapshot.arenaPhaseLabel}
            </div>
            {snapshot.overdriveActive && (
              <div
                data-testid="hud-overdrive-pill"
                style={{
                  marginTop: 2,
                  padding: '2px 7px',
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  color: '#FFD166',
                  background: 'rgba(255, 43, 214, 0.28)',
                  border: '1px solid rgba(255, 43, 214, 0.65)'
                }}
              >
                OVERDRIVE +35%
              </div>
            )}
            {snapshot.skyLanceUnlocked && snapshot.skyLanceLocked && (
              <div
                data-testid="hud-skylance-lock"
                style={{
                  marginTop: 2,
                  padding: '2px 7px',
                  fontSize: 9,
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  color: '#070A12',
                  background: 'var(--cyan)'
                }}
              >
                AA LOCKED
              </div>
            )}
          </div>

          {/* Top-Right: Pause & Active Weapons */}
          <div className="hud-right-col">
            <button
              type="button"
              data-testid="pause-button"
              aria-label="Pause game"
              className="hud-interactive neon-panel chamfer-sm"
              style={{
                width: 46,
                height: 46,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
              onClick={onPause}
            >
              <PauseIcon />
            </button>
            <div
              className="neon-panel chamfer-sm"
              style={{ display: 'flex', gap: 6, padding: '4px 7px' }}
              aria-label="Active weapons"
            >
              {snapshot.activeWeapons.map((w) => {
                const isEvolved = snapshot.weaponEvolutions.includes(w);
                return (
                  <span
                    key={w}
                    style={{
                      display: 'inline-flex',
                      padding: 1,
                      borderRadius: 3,
                      border: isEvolved ? '1px solid var(--magenta)' : 'none'
                    }}
                  >
                    <WeaponIcon weapon={w} size={16} />
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Transient Alert Banner */}
        {snapshot.alertBanner && !snapshot.bossWarningActive && (
          <div
            data-testid="hud-alert-banner"
            className="chamfer-sm"
            style={{
              alignSelf: 'center',
              padding: '4px 12px',
              background: 'rgba(0, 240, 255, 0.18)',
              border: '1px solid var(--cyan)',
              color: '#E6FBFF',
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.1em'
            }}
          >
            {snapshot.alertBanner}
          </div>
        )}

        {/* Boss Warning Banner */}
        {snapshot.bossWarningActive && (
          <div
            data-testid="boss-warning-banner"
            className="chamfer-sm"
            style={{
              alignSelf: 'center',
              padding: '6px 14px',
              background: 'rgba(255, 46, 76, 0.28)',
              border: '1px solid var(--red)',
              color: '#FFE6EA',
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: '0.14em'
            }}
          >
            WARNING // REACTOR WARDEN INBOUND
          </div>
        )}

        {/* Boss Health Bar */}
        {snapshot.boss && snapshot.boss.active && (
          <div
            data-testid="boss-health-bar"
            className="neon-panel-magenta chamfer-sm"
            style={{
              width: '100%',
              maxWidth: 360,
              alignSelf: 'center',
              padding: '7px 12px',
              borderColor: 'var(--orange)'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: '0.12em',
                color: '#FFD5BD',
                marginBottom: 4
              }}
            >
              <span>
                {snapshot.boss.name}
                {!snapshot.boss.isMiniBoss && snapshot.boss.phase > 1
                  ? ` · P${snapshot.boss.phase}`
                  : ''}
              </span>
              <span className="tabular">
                {snapshot.boss.hp} / {snapshot.boss.maxHp}
              </span>
            </div>
            <div className="hp-bar-track" style={{ borderColor: 'rgba(255,107,26,0.65)', height: 10 }}>
              <div
                style={{
                  height: '100%',
                  width: `${Math.max(0, (snapshot.boss.hp / snapshot.boss.maxHp) * 100)}%`,
                  background: 'linear-gradient(90deg, var(--red), var(--orange))'
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Area: Level-1 Tip + Touch Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {snapshot.showXpHint && snapshot.pendingChoices.length === 0 && (
          <div
            data-testid="hud-xp-hint"
            className="chamfer-sm"
            style={{
              alignSelf: 'center',
              padding: '5px 10px',
              background: 'rgba(10, 15, 28, 0.88)',
              border: '1px solid rgba(44, 242, 214, 0.5)',
              color: '#D5FFF8',
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.05em',
              textAlign: 'center',
              maxWidth: 336
            }}
          >
            GRAB CYAN XP TO LEVEL UP · HIT TURBO PADS TO BOOST · DODGE BIG BOT EXPLOSIONS
          </div>
        )}

        <div
          className={`hud-bottom-controls${snapshot.settings.controlScale === 'large' ? ' controls-large' : ''}`}
          style={{
            flexDirection:
              snapshot.settings.controlLayout === 'left_handed' ? 'row-reverse' : 'row'
          }}
        >
          <div
            ref={joyRef}
            data-testid="virtual-joystick"
            className="joystick-zone hud-interactive"
            onPointerDown={(e) => {
              activePointerId.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateStickFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (activePointerId.current === e.pointerId) {
                updateStickFromPointer(e.clientX, e.clientY);
              }
            }}
            onPointerUp={(e) => {
              if (activePointerId.current === e.pointerId) {
                resetStick();
              }
            }}
            onPointerCancel={resetStick}
          >
            <div
              className="joystick-knob"
              style={{
                transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
            {snapshot.jumpUnlocked && (
              <button
                type="button"
                data-testid="jump-button"
                className={`jump-btn hud-interactive ${snapshot.jumpReady ? '' : 'cooling'}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onJump();
                }}
              >
                <span>JUMP</span>
                <span className="tabular" style={{ fontSize: 9 }}>
                  {snapshot.jumpReady
                    ? `${snapshot.jumpMaxHeight.toFixed(1)}u`
                    : `${Math.round(snapshot.jumpCooldownRatio * 100)}%`}
                </span>
              </button>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
              <button
                type="button"
                data-testid="dash-button"
                className={`dash-btn hud-interactive ${snapshot.dashReady ? '' : 'cooling'}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onDash();
                }}
              >
                <span>DASH</span>
                {!snapshot.dashReady && (
                  <span className="tabular" style={{ fontSize: 10 }}>
                    {Math.round(snapshot.dashCooldownRatio * 100)}%
                  </span>
                )}
              </button>

              <div className="momentum-pill" data-testid="hud-momentum">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 8,
                    fontWeight: 800,
                    letterSpacing: '0.07em',
                    color: snapshot.boostActive ? '#34F59A' : 'var(--cyan)'
                  }}
                >
                  <span>{snapshot.boostActive ? 'TURBO' : 'SPRINT'}</span>
                  <span className="tabular">{momentumPct}%</span>
                </div>
                <div className="momentum-track">
                  <div
                    style={{
                      height: '100%',
                      width: `${momentumPct}%`,
                      background: snapshot.boostActive
                        ? 'linear-gradient(90deg, #2CF2D6, #FF2BD6)'
                        : 'var(--cyan)',
                      transition: 'width 80ms linear'
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
