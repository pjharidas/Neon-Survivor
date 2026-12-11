import type { BossEntity, EnemyEntity, PlayerState, SimEvent } from '../core/types';
import type { SceneManager } from './sceneManager';

interface FloatingText {
  worldX: number;
  worldY: number;
  worldZ: number;
  text: string;
  color: string;
  scale: number;
  vy: number;
  life: number;
  maxLife: number;
}

export class CombatOverlay2D {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly items: FloatingText[] = [];
  private lowHpPulse = 0;
  private wasDirty = false;
  private cachedGrad: CanvasGradient | null = null;
  private cachedGradW = 0;
  private cachedGradH = 0;
  private cachedGradAlphaKey = -1;

  public constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  public clear(): void {
    this.items.length = 0;
    this.wasDirty = false;
    if (this.ctx) {
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  public consumeEvents(events: readonly SimEvent[]): void {
    for (const ev of events) {
      if (this.items.length >= 64) {
        this.items.shift();
      }
      switch (ev.type) {
        case 'damage_number':
          this.items.push({
            worldX: ev.x + ((this.items.length % 5) - 2) * 0.14,
            worldY: ev.isPlayer ? 2.1 : 1.5,
            worldZ: ev.z,
            text: ev.isPlayer ? `-${ev.amount}` : ev.isCrit ? `${ev.amount}!` : `${ev.amount}`,
            color: ev.isPlayer ? '#FF2E4C' : ev.isCrit ? '#FFD166' : '#00F0FF',
            scale: ev.isCrit ? 1.35 : 1.0,
            vy: 1.5,
            life: ev.isCrit ? 0.72 : 0.55,
            maxLife: ev.isCrit ? 0.72 : 0.55
          });
          break;
        case 'xp_gain_popup':
          this.items.push({
            worldX: ev.x,
            worldY: 1.35,
            worldZ: ev.z,
            text: `+${ev.amount} XP`,
            color: '#2CF2D6',
            scale: 0.95,
            vy: 1.35,
            life: 0.65,
            maxLife: 0.65
          });
          break;
        case 'pickup_collect':
          this.items.push({
            worldX: ev.x,
            worldY: 1.9,
            worldZ: ev.z,
            text:
              ev.kind === 'repair'
                ? '+25 HP / +5 MAX'
                : ev.kind === 'magnet'
                  ? 'MAGNET!'
                  : 'OVERDRIVE!',
            color:
              ev.kind === 'repair'
                ? '#34F59A'
                : ev.kind === 'magnet'
                  ? '#2CF2D6'
                  : '#FF2BD6',
            scale: 1.15,
            vy: 1.4,
            life: 0.95,
            maxLife: 0.95
          });
          break;
        case 'pickup_destroyed':
          this.items.push({
            worldX: ev.x,
            worldY: 1.6,
            worldZ: ev.z,
            text: 'DROP DESTROYED',
            color: '#FF6B1A',
            scale: 1.0,
            vy: 1.2,
            life: 0.85,
            maxLife: 0.85
          });
          break;
        case 'shield_break':
          this.items.push({
            worldX: ev.x,
            worldY: 2.2,
            worldZ: ev.z,
            text: 'SHIELD BROKEN!',
            color: '#00F0FF',
            scale: 1.1,
            vy: 1.2,
            life: 0.8,
            maxLife: 0.8
          });
          break;
        case 'shield_recharged':
          this.items.push({
            worldX: ev.x,
            worldY: 2.2,
            worldZ: ev.z,
            text: 'SHIELD FULL',
            color: '#2CF2D6',
            scale: 1.05,
            vy: 1.1,
            life: 0.75,
            maxLife: 0.75
          });
          break;
        case 'hero_evolved':
          this.items.push({
            worldX: ev.x,
            worldY: 2.6,
            worldZ: ev.z,
            text:
              ev.stage === 3
                ? 'APEX OVERLORD!'
                : ev.stage === 2
                  ? 'CYBER KNIGHT!'
                  : 'STRIKER EVOLVED!',
            color: ev.stage === 3 ? '#FF2BD6' : '#00F0FF',
            scale: 1.32,
            vy: 1.15,
            life: 1.25,
            maxLife: 1.25
          });
          break;
        case 'volatile_armed':
          this.items.push({
            worldX: ev.x,
            worldY: 1.9,
            worldZ: ev.z,
            text: 'CORE CRITICAL!',
            color: '#FF6B1A',
            scale: 1.15,
            vy: 0.85,
            life: 0.8,
            maxLife: 0.8
          });
          break;
        case 'phase_dodge':
          this.items.push({
            worldX: ev.x,
            worldY: 2.3,
            worldZ: ev.z,
            text: 'PHASE DODGE!',
            color: '#2CF2D6',
            scale: 1.25,
            vy: 1.4,
            life: 0.9,
            maxLife: 0.9
          });
          break;
        case 'boost_pad_trigger':
          this.items.push({
            worldX: ev.x,
            worldY: 1.8,
            worldZ: ev.z,
            text: 'TURBO BOOST!',
            color: '#00F0FF',
            scale: 1.15,
            vy: 1.35,
            life: 0.85,
            maxLife: 0.85
          });
          break;
        case 'launch_pad_trigger':
          this.items.push({
            worldX: ev.x,
            worldY: 2.0,
            worldZ: ev.z,
            text: 'LAUNCH!',
            color: '#2CF2D6',
            scale: 1.2,
            vy: 1.5,
            life: 0.85,
            maxLife: 0.85
          });
          break;
        case 'pylon_overcharge':
          this.items.push({
            worldX: ev.x,
            worldY: 2.1,
            worldZ: ev.z,
            text: 'PYLON SURGE!',
            color: '#00F0FF',
            scale: 1.25,
            vy: 1.3,
            life: 0.95,
            maxLife: 0.95
          });
          break;
        case 'weapon_evolved':
          this.items.push({
            worldX: ev.x,
            worldY: 2.5,
            worldZ: ev.z,
            text: ev.title,
            color: '#FF2BD6',
            scale: 1.32,
            vy: 1.15,
            life: 1.25,
            maxLife: 1.25
          });
          break;
        case 'synergy_trigger':
          this.items.push({
            worldX: ev.x,
            worldY: 2.0,
            worldZ: ev.z,
            text: ev.name,
            color: '#FFD166',
            scale: 1.08,
            vy: 1.25,
            life: 0.78,
            maxLife: 0.78
          });
          break;
        default:
          break;
      }
    }
  }

  public render(
    dt: number,
    scene: SceneManager,
    player: PlayerState,
    enemies: readonly EnemyEntity[],
    boss: BossEntity | null,
    isPlaying: boolean,
    reducedClutter = false
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      this.wasDirty = false;
      this.cachedGrad = null;
    }

    if (!isPlaying) {
      if (this.wasDirty) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.wasDirty = false;
      }
      return;
    }

    const hpRatio = player.hp / Math.max(1, player.maxHp);
    const hasLowHp = hpRatio <= 0.32 && player.hp > 0;
    const hasBoss = Boolean(boss && boss.active);
    const hasItems = this.items.length > 0;
    let hasWorldHpBar = false;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || e.hp <= 0) continue;
      if (e.isElite || (e.archetype === 'bulwark' && e.hp < e.maxHp)) {
        hasWorldHpBar = true;
        break;
      }
    }

    if (!hasLowHp && !hasBoss && !hasItems && !hasWorldHpBar) {
      if (this.wasDirty) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.wasDirty = false;
      }
      return;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    this.wasDirty = true;

    // 1. Low-HP crimson edge vignette
    if (hasLowHp) {
      this.lowHpPulse += dt * 5.2;
      const alpha = 0.14 + Math.abs(Math.sin(this.lowHpPulse)) * 0.18;
      const alphaKey = Math.round(alpha * 50);
      if (
        !this.cachedGrad ||
        this.cachedGradW !== width ||
        this.cachedGradH !== height ||
        this.cachedGradAlphaKey !== alphaKey
      ) {
        const grad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          width * 0.3,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.72
        );
        grad.addColorStop(0, 'rgba(255, 46, 76, 0)');
        grad.addColorStop(1, `rgba(255, 46, 76, ${(alphaKey / 50).toFixed(2)})`);
        this.cachedGrad = grad;
        this.cachedGradW = width;
        this.cachedGradH = height;
        this.cachedGradAlphaKey = alphaKey;
      }
      ctx.fillStyle = this.cachedGrad;
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Mini world-space HP bars for Elites and damaged Bulwarks
    if (hasWorldHpBar) {
      for (const enemy of enemies) {
        if (enemy.hp <= 0) continue;
        if (!enemy.isElite && !(enemy.archetype === 'bulwark' && enemy.hp < enemy.maxHp)) {
          continue;
        }
        const pos = scene.projectWorldToScreen(enemy.x, enemy.isElite ? 2.2 : 2.35, enemy.z);
        if (!pos.visible) continue;

        const barW = enemy.isElite ? 44 : 38;
        const barH = 5;
        const bx = pos.x - barW / 2;
        const by = pos.y;
        ctx.fillStyle = 'rgba(7, 10, 18, 0.85)';
        ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
        const frac = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
        ctx.fillStyle = enemy.isElite ? '#FF2BD6' : '#8B5CF6';
        ctx.fillRect(bx, by, barW * frac, barH);
      }
    }

    // 3. Off-screen directional indicator arrow for Reactor Warden
    if (boss && boss.active) {
      const bossScreen = scene.projectWorldToScreen(boss.x, 2.0, boss.z);
      if (!bossScreen.inBounds) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const dx = bossScreen.visible ? bossScreen.x - cx : cx - bossScreen.x;
        const dy = bossScreen.visible ? bossScreen.y - cy : cy - bossScreen.y;
        const angle = Math.atan2(dy, dx);
        const padX = width * 0.42;
        const padY = height * 0.34;
        const ax = cx + Math.cos(angle) * padX;
        const ay = cy + Math.sin(angle) * padY;

        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(angle);
        ctx.fillStyle = '#FF6B1A';
        ctx.strokeStyle = '#070A12';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-8, -8);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-8, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Floating damage numbers, crits, and +XP popups
    if (hasItems) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(7, 10, 18, 0.9)';
      let lastFontSize = -1;

      for (let i = this.items.length - 1; i >= 0; i--) {
        const item = this.items[i];
        if (!item) continue;
        item.life -= dt;
        if (item.life <= 0) {
          this.items.splice(i, 1);
          continue;
        }
        item.worldY += item.vy * dt;
        if (reducedClutter && item.scale <= 1.0 && !item.text.includes('XP')) continue;
        const screen = scene.projectWorldToScreen(item.worldX, item.worldY, item.worldZ);
        if (!screen.visible) continue;

        const alpha = Math.min(1, item.life / (item.maxLife * 0.45));
        const fontSize = Math.round(14 * item.scale);
        const drawX = Math.max(64, Math.min(width - 64, screen.x));
        ctx.globalAlpha = alpha;
        if (fontSize !== lastFontSize) {
          ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
          lastFontSize = fontSize;
        }
        ctx.strokeText(item.text, drawX, screen.y);
        ctx.fillStyle = item.color;
        ctx.fillText(item.text, drawX, screen.y);
      }

      ctx.globalAlpha = 1;
    }
  }
}
