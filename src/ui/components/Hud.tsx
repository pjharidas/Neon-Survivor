import React, { useRef, useState } from 'react';
import type { HudSnapshot } from '../../core/types';
import { PauseIcon, WeaponIcon } from '../icons/GameIcons';
import { formatDuration } from './MainMenu';

interface HudProps {
  snapshot: HudSnapshot;
  onPause: () => void;
  onJoystickMove: (x: number, z: number) => void;
  onDash: () => void;
}

export const Hud: React.FC<HudProps> = ({
  snapshot,
  onPause,
  onJoystickMove,
  onDash
}) => {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const xpRatio = Math.min(1, snapshot.xp / Math.max(1, snapshot.xpToNext));
  const filledSegments = Math.floor(xpRatio * 10);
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
      {/* Top Bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <div className="hud-top-row">
          {/* Top-Left: Level, Explicit XP, Shield, HP */}
          <div
            className="hud-left-col neon-panel chamfer-sm"
            style={{ padding: '7px 9px', minWidth: 138 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span
                data-testid="hud-level"
                style={{ fontSize: 12, fontWeight: 800, color: 'var(--cyan)', letterSpacing: '0.07em' }}
              >
                LVL {snapshot.level}
              </span>
              <span
                data-testid="hud-xp-text"
                className="tabular"
                style={{ fontSize: 10, fontWeight: 700, color: 'var(--xp-teal)' }}
              >
                XP {snapshot.xp}/{snapshot.xpToNext}
              </span>
            </div>
            <div className="xp-segments" aria-label="XP progress">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div
                  key={idx}
                  className={`xp-segment ${idx < filledSegments ? 'filled' : ''}`}
                />
              ))}
            </div>

            {/* Rechargeable Aegis Shield Bar */}
            <div
              className="hp-bar-track"
              style={{ height: 7, borderColor: 'rgba(139, 92, 246, 0.55)' }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${shieldRatio * 100}%`,
                  background: snapshot.shieldRecharging
                    ? 'linear-gradient(90deg, #8B5CF6, #00F0FF)'
                    : '#00F0FF',
                  transition: 'width 90ms linear'
                }}
              />
            </div>

            {/* HP Bar */}
            <div className="hp-bar-track" style={{ height: 10 }}>
              <div
                className={`hp-bar-fill ${hpRatio <= 0.3 ? 'low' : ''}`}
                style={{ width: `${hpRatio * 100}%` }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 4
              }}
            >
              <span
                data-testid="hud-hp"
                className="tabular"
                style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-main)' }}
              >
                HP {snapshot.hp}/{snapshot.maxHp}
              </span>
              <span
                data-testid="hud-shield"
                className="tabular"
                style={{ fontSize: 10, fontWeight: 700, color: '#A5B4FC' }}
              >
                SHD {snapshot.shield}/{snapshot.maxShield}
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
            style={{ padding: '7px 10px', minWidth: 96 }}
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
            {(snapshot.overdriveActive || snapshot.comboCount >= 3) && (
              <div
                data-testid="hud-combo-pill"
                style={{
                  marginTop: 2,
                  padding: '2px 7px',
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  color: snapshot.overdriveActive ? '#FFD166' : 'var(--magenta)',
                  background: snapshot.overdriveActive
                    ? 'rgba(255, 43, 214, 0.28)'
                    : 'rgba(139, 92, 246, 0.22)',
                  border: '1px solid rgba(255, 43, 214, 0.65)'
                }}
              >
                {snapshot.overdriveActive
                  ? 'OVERDRIVE +35%'
                  : `COMBO ×${snapshot.comboCount}`}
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
              {snapshot.activeWeapons.map((w) => (
                <WeaponIcon key={w} weapon={w} size={16} />
              ))}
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
              <span>{snapshot.boss.name}</span>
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

      {/* Bottom Area: Optional Level-1 XP/Health Hint + Touch Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {snapshot.showXpHint && (
          <div
            data-testid="hud-xp-hint"
            className="chamfer-sm"
            style={{
              alignSelf: 'center',
              padding: '5px 10px',
              background: 'rgba(10, 15, 28, 0.84)',
              border: '1px solid rgba(44, 242, 214, 0.5)',
              color: '#D5FFF8',
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.06em',
              textAlign: 'center',
              maxWidth: 330
            }}
          >
            GRAB CYAN XP TO UNLOCK UPGRADES · COLLECT GREEN HEALTH PODS BEFORE ENEMY FIRE DESTROYS THEM
          </div>
        )}

        <div className="hud-bottom-controls">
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
    </div>
  );
};
