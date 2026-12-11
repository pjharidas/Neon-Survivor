import { SIMULATION_CONFIG } from '../data/config';
import { DEFAULT_WAVE_SCHEDULE, type WavePhase } from '../data/waves';
import type { RngSource } from '../core/rng';
import type { EnemyArchetype, EnemyEntity, LevelBounds, PlayerState, SimEvent } from '../core/types';
import { spawnEnemy } from './enemySystem';
import { ZONE_A_BOUNDS } from './levelLayout';

export class WaveDirector {
  private readonly schedule: readonly WavePhase[];
  private readonly bossSpawnSeconds: number;
  private readonly bossWarningSeconds: number;
  private spawnTimer = 0.6;
  private warningEmitted = false;
  private bossTriggered = false;

  public constructor(
    schedule: readonly WavePhase[] = DEFAULT_WAVE_SCHEDULE,
    bossSpawnSeconds: number = SIMULATION_CONFIG.bossSpawnTimeSeconds,
    bossWarningLeadSeconds: number = SIMULATION_CONFIG.bossWarningSecondsBeforeSpawn
  ) {
    this.schedule = schedule;
    this.bossSpawnSeconds = bossSpawnSeconds;
    this.bossWarningSeconds = Math.max(0, bossSpawnSeconds - bossWarningLeadSeconds);
  }

  public getPhaseAt(elapsedSeconds: number): WavePhase {
    for (const phase of this.schedule) {
      if (elapsedSeconds >= phase.startSeconds && elapsedSeconds < phase.endSeconds) {
        return phase;
      }
    }
    return this.schedule[this.schedule.length - 1]!;
  }

  public isWarningActive(elapsedSeconds: number): boolean {
    return (
      !this.bossTriggered &&
      elapsedSeconds >= this.bossWarningSeconds &&
      elapsedSeconds < this.bossSpawnSeconds
    );
  }

  public reset(): void {
    this.spawnTimer = 0.6;
    this.warningEmitted = false;
    this.bossTriggered = false;
  }

  public update(
    dt: number,
    elapsedSeconds: number,
    rng: RngSource,
    nextId: () => number,
    player: PlayerState,
    enemies: EnemyEntity[],
    events: SimEvent[],
    onBossTrigger: () => void,
    enemySpeedScale = 1,
    bounds: LevelBounds = ZONE_A_BOUNDS
  ): WavePhase {
    const phase = this.getPhaseAt(elapsedSeconds);

    if (!this.warningEmitted && elapsedSeconds >= this.bossWarningSeconds && !this.bossTriggered) {
      this.warningEmitted = true;
      events.push({ type: 'boss_warning' });
    }

    if (!this.bossTriggered && elapsedSeconds >= this.bossSpawnSeconds) {
      this.bossTriggered = true;
      onBossTrigger();
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      // Give breathing room when near the enemy cap
      const nearCap = enemies.length >= SIMULATION_CONFIG.normalEnemyCap - 4;
      this.spawnTimer = nearCap ? phase.spawnInterval * 1.8 : phase.spawnInterval;

      if (enemies.length < SIMULATION_CONFIG.normalEnemyCap) {
        for (let i = 0; i < phase.batchSize; i++) {
          if (enemies.length >= SIMULATION_CONFIG.normalEnemyCap) break;
          const archetype = this.pickWeightedArchetype(rng, phase.weights);
          spawnEnemy(
            enemies,
            rng,
            nextId,
            player,
            archetype,
            phase.hpScale,
            phase.damageScale,
            events,
            false,
            enemySpeedScale,
            bounds
          );
        }
      }
    }

    return phase;
  }

  private pickWeightedArchetype(
    rng: RngSource,
    weights: Partial<Record<EnemyArchetype, number>>
  ): EnemyArchetype {
    const entries = Object.entries(weights) as Array<[EnemyArchetype, number]>;
    let total = 0;
    for (const [, w] of entries) total += w;
    let roll = rng.range(0, total || 1);
    for (const [arch, w] of entries) {
      roll -= w;
      if (roll <= 0) return arch;
    }
    return entries[0]?.[0] ?? 'scrapper';
  }
}
