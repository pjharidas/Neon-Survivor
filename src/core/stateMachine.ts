import type { GameState } from './types';

const ALLOWED_TRANSITIONS: Record<GameState, readonly GameState[]> = {
  BOOT: ['MAIN_MENU'],
  MAIN_MENU: ['STARTING_RUN'],
  STARTING_RUN: ['PLAYING'],
  PLAYING: ['PAUSED', 'LEVEL_UP', 'VICTORY', 'GAME_OVER'],
  PAUSED: ['PLAYING', 'MAIN_MENU', 'STARTING_RUN'],
  LEVEL_UP: ['PLAYING'],
  VICTORY: ['RESULTS'],
  GAME_OVER: ['RESULTS'],
  RESULTS: ['MAIN_MENU', 'STARTING_RUN']
};

export class GameStateMachine {
  private current: GameState = 'BOOT';

  public get state(): GameState {
    return this.current;
  }

  public canTransition(next: GameState): boolean {
    return ALLOWED_TRANSITIONS[this.current].includes(next);
  }

  public transition(next: GameState): GameState {
    if (!this.canTransition(next)) {
      throw new Error(`Invalid game state transition: ${this.current} -> ${next}`);
    }
    this.current = next;
    return this.current;
  }
}
