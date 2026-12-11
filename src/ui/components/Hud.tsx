import React, { useRef, useState } from 'react';
import type { GunType, HudSnapshot } from '../../core/types';
import { getArenaDefinition } from '../../data/arenas';
import { GUN_DEFINITIONS } from '../../data/guns';
import { PauseIcon, WeaponIcon } from '../icons/GameIcons';
import { formatDuration } from './MainMenu';

interface HudProps {
  snapshot: HudSnapshot;
  hideControls?: boolean;
  onPause: () => void;
  onJoystickMove: (x: number, z: number) => void;
  onDash: () => void;
  onJump: () => void;
  onBirdEye?: () => void;
  onEarthquake?: () => void;
  onLookDrag?: (dx: number, dy: number) => void;
  onTouchFire?: (held: boolean) => void;
  onToggleAim?: () => void;
  onSelectGun?: (gun: GunType) => void;
}

export const Hud: React.FC<HudProps> = ({
  snapshot,
  hideControls = false,
  onPause,
  onJoystickMove,
  onDash,
  onJump,
  onBirdEye,
  onEarthquake,
  onLookDrag,
  onTouchFire,
  onToggleAim,
  onSelectGun
}) => {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const lookPointerId = useRef<number | null>(null);
  const lookLastX = useRef<number>(0);
  const lookLastY = useRef<number>(0);
  const firePointerId = useRef<number | null>(null);
  const fireLastX = useRef<number>(0);
  const fireLastY = useRef<number>(0);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const arenaDef = getArenaDefinition(snapshot.arenaId);
  const xpRatio = Math.max(0, Math.min(1, snapshot.xp / Math.max(1, snapshot.xpToNext)));
  const hpRatio = Math.max(0, Math.min(1, snapshot.hp / Math.max(1, snapshot.maxHp)));
  const shieldRatio = Math.max(
    0,
    Math.min(1, snapshot.shield / Math.max(1, snapshot.maxShield))
  );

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
      {!hideControls && (
        <>
          <div
            className={`crosshair-wrap reticle-${snapshot.activeGun} ${
              snapshot.isAiming ? 'ads' : ''
            } ${snapshot.targetInSight ? 'target-locked' : ''}`}
            style={{
              '--bloom-px': `${Math.round(
                (snapshot.isAiming ? 4 : 8) +
                  Math.min(1.6, snapshot.aimBloom) * (snapshot.isAiming ? 8 : 14)
              )}px`
            } as React.CSSProperties}
            aria-hidden="true"
          >
            <span className="crosshair-arm crosshair-arm-top" />
            <span className="crosshair-arm crosshair-arm-right" />
            <span className="crosshair-arm crosshair-arm-bottom" />
            <span className="crosshair-arm crosshair-arm-left" />
            <span className="crosshair-dot" />
            {snapshot.hitMarkerActive && (
              <span className={`crosshair-hitmarker ${snapshot.hitMarkerCrit ? 'crit' : ''}`} />
            )}
          </div>
          <div
            className="touch-look-zone"
            onPointerDown={(e) => {
              if (e.pointerType !== 'touch') return;
              lookPointerId.current = e.pointerId;
              lookLastX.current = e.clientX;
              lookLastY.current = e.clientY;
            }}
            onPointerMove={(e) => {
              if (e.pointerType !== 'touch' || lookPointerId.current !== e.pointerId) return;
              const dx = e.clientX - lookLastX.current;
              const dy = e.clientY - lookLastY.current;
              lookLastX.current = e.clientX;
              lookLastY.current = e.clientY;
              if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
                onLookDrag?.(dx * 1.45, dy * 1.15);
              }
            }}
            onPointerUp={(e) => {
              if (lookPointerId.current === e.pointerId) {
                lookPointerId.current = null;
              }
            }}
            onPointerCancel={() => {
              lookPointerId.current = null;
            }}
          />
        </>
      )}

      {/* Top Bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div className="hud-top-row">
          {/* Top-Left: HP, SHIELD, XP */}
          <div
            className="hud-left-col neon-panel chamfer-sm"
            style={{
              padding: '6px 8px',
              minWidth: 152,
              background: 'rgba(8, 12, 24, 0.9)'
            }}
          >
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

            <div
              className="stat-meter"
              style={{ border: '1.5px solid rgba(0, 240, 255, 0.72)' }}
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

            <div
              className="stat-meter"
              style={{ border: '1.5px solid rgba(255, 43, 214, 0.78)' }}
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

          {/* Top-Center: Clean Timer + Arena + Clear 1-Line Objective */}
          <div
            className="hud-center-col neon-panel chamfer-sm"
            style={{ padding: '6px 12px', minWidth: 132 }}
          >
            <div
              data-testid="hud-timer"
              className="tabular"
              style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.05, letterSpacing: '0.06em' }}
            >
              {formatDuration(snapshot.elapsedSeconds)}
            </div>
            <div
              data-testid="hud-arena-phase"
              style={{
                fontSize: 9,
                fontWeight: 800,
                letterSpacing: '0.1em',
                color: 'var(--text-muted)'
              }}
            >
              ARENA {arenaDef.number} · {arenaDef.shortName}
            </div>
            <div
              data-testid="hud-objective"
              className={
                snapshot.sectorPhase === 'corridor_run' || snapshot.sectorPhase === 'sector_exit'
                  ? 'hud-objective-run'
                  : undefined
              }
              style={{
                marginTop: 2,
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: '0.05em',
                color:
                  snapshot.sectorPhase === 'corridor_run' || snapshot.sectorPhase === 'sector_exit'
                    ? '#34F59A'
                    : snapshot.bossWarningActive
                      ? '#FF6B1A'
                      : snapshot.boss?.active
                        ? '#FFD166'
                        : 'var(--cyan)'
              }}
            >
              {snapshot.arenaObjectiveText}
            </div>
            {snapshot.overdriveActive && (
              <div
                data-testid="hud-overdrive-pill"
                style={{
                  marginTop: 2,
                  padding: '1px 6px',
                  fontSize: 9,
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
          </div>

          {/* Top-Right: Kills + Pause + Active Weapons */}
          <div className="hud-right-col">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div
                data-testid="hud-score"
                className="neon-panel chamfer-sm tabular"
                style={{
                  padding: '5px 8px',
                  fontSize: 10,
                  fontWeight: 800,
                  color: 'var(--xp-teal)'
                }}
              >
                {snapshot.kills} KILLS
              </div>
              <button
                type="button"
                data-testid="pause-button"
                aria-label="Pause game"
                className="hud-interactive neon-panel chamfer-sm"
                style={{
                  width: 44,
                  height: 44,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
                onClick={onPause}
              >
                <PauseIcon />
              </button>
            </div>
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

        {snapshot.alertBanner && !snapshot.bossWarningActive && (
          <div
            data-testid="hud-alert-banner"
            className="chamfer-sm"
            style={{
              alignSelf: 'center',
              padding: '3px 12px',
              background: 'rgba(0, 240, 255, 0.18)',
              border: '1px solid var(--cyan)',
              color: '#E6FBFF',
              fontSize: 10.5,
              fontWeight: 800,
              letterSpacing: '0.1em'
            }}
          >
            {snapshot.alertBanner}
          </div>
        )}

        {snapshot.bossWarningActive && (
          <div
            data-testid="boss-warning-banner"
            className="chamfer-sm"
            style={{
              alignSelf: 'center',
              padding: '5px 14px',
              background: 'rgba(255, 46, 76, 0.28)',
              border: '1px solid var(--red)',
              color: '#FFE6EA',
              fontSize: 11.5,
              fontWeight: 800,
              letterSpacing: '0.12em'
            }}
          >
            WARNING // {arenaDef.bossName} INBOUND
          </div>
        )}

        {snapshot.boss && snapshot.boss.active && (
          <div
            data-testid="boss-health-bar"
            className="neon-panel-magenta chamfer-sm"
            style={{
              width: '100%',
              maxWidth: 360,
              alignSelf: 'center',
              padding: '6px 12px',
              borderColor: 'var(--orange)'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11.5,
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
            <div className="hp-bar-track" style={{ borderColor: 'rgba(255,107,26,0.65)', height: 9 }}>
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

      {/* Bottom Gun Arsenal Rack (Desktop Q / 1-4 / Wheel + Touch Tap) */}
      {!hideControls && snapshot.unlockedGuns.length > 0 && (
        <div className="gun-rack hud-interactive" data-testid="gun-rack" aria-label="Weapon Arsenal">
          {snapshot.unlockedGuns.map((gunId, idx) => {
            const def = GUN_DEFINITIONS[gunId];
            const isActive = snapshot.activeGun === gunId;
            return (
              <button
                key={gunId}
                type="button"
                data-testid={`gun-slot-${gunId}`}
                className={`gun-slot-btn ${isActive ? 'active' : ''}`}
                style={{ '--gun-accent': def.accent } as React.CSSProperties}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onSelectGun?.(gunId);
                }}
              >
                <span className="gun-slot-key">{idx + 1}</span>
                <span className="gun-slot-name">{def.shortName}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Bottom Controls (hidden during full-screen cinema cutscenes) */}
      {!hideControls && (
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

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
            <button
              type="button"
              data-testid="earthquake-button"
              className={`quake-btn hud-interactive ${snapshot.earthquakeReady ? 'ready' : 'cooling'}`}
              onPointerDown={(e) => {
                e.preventDefault();
                onEarthquake?.();
              }}
            >
              <span>QUAKE</span>
              <span className="tabular" style={{ fontSize: 9 }}>
                {snapshot.earthquakeReady
                  ? 'READY'
                  : `${snapshot.earthquakeCharge}/${snapshot.earthquakeMaxCharge}`}
              </span>
            </button>

            {snapshot.birdEyeUnlocked && (
              <button
                type="button"
                data-testid="bird-eye-button"
                className={`sky-btn hud-interactive ${
                  snapshot.birdEyeActive ? 'active' : snapshot.birdEyeReady ? '' : 'cooling'
                }`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onBirdEye?.();
                }}
              >
                <span>SKY</span>
                <span className="tabular" style={{ fontSize: 9 }}>
                  {snapshot.birdEyeActive
                    ? `${snapshot.birdEyeRemaining.toFixed(1)}s`
                    : snapshot.birdEyeReady
                      ? '3s'
                      : `${Math.round(snapshot.birdEyeCooldownRatio * 100)}%`}
                </span>
              </button>
            )}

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

            <button
              type="button"
              data-testid="aim-button"
              className={`aim-btn hud-interactive ${snapshot.isAiming ? 'active' : ''}`}
              onPointerDown={(e) => {
                e.preventDefault();
                onToggleAim?.();
              }}
            >
              <span>AIM</span>
            </button>

            <button
              type="button"
              data-testid="fire-button"
              className="fire-btn hud-interactive"
              onPointerDown={(e) => {
                e.preventDefault();
                firePointerId.current = e.pointerId;
                fireLastX.current = e.clientX;
                fireLastY.current = e.clientY;
                e.currentTarget.setPointerCapture(e.pointerId);
                onTouchFire?.(true);
              }}
              onPointerMove={(e) => {
                if (firePointerId.current !== e.pointerId) return;
                const dx = e.clientX - fireLastX.current;
                const dy = e.clientY - fireLastY.current;
                fireLastX.current = e.clientX;
                fireLastY.current = e.clientY;
                if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
                  onLookDrag?.(dx * 1.35, dy * 1.1);
                }
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                if (firePointerId.current === e.pointerId) {
                  firePointerId.current = null;
                }
                onTouchFire?.(false);
              }}
              onPointerCancel={() => {
                firePointerId.current = null;
                onTouchFire?.(false);
              }}
            >
              <span>FIRE</span>
            </button>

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
          </div>
        </div>
      )}
    </div>
  );
};
