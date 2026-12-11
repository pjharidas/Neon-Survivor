import type { StorySpeaker } from '../core/types';

export interface StoryCutsceneBeat {
  id: string;
  speaker: StorySpeaker;
  speakerName: string;
  speakerRole: string;
  line: string;
  durationSeconds: number;
  cameraZoom: number;
  slowMoScale: number;
  portraitPath: string;
  accent: 'cyan' | 'magenta' | 'orange';
}

export const PORTRAIT_PATHS: Record<StorySpeaker, string> = {
  kai_rookie: './assets/portraits/kai-rookie.png',
  kai_awakened: './assets/portraits/kai-awakened.png',
  mina: './assets/portraits/mina.png',
  vex: './assets/portraits/vex.png',
  grid_ghost: './assets/portraits/grid-ghost.png',
  warden: './assets/portraits/warden-09.png'
};

export const MENU_PREMISE =
  'The Last Spark: Lower Sector 9 goes dark in 07:00. Climb the Foundry, unlock the stolen Core, and expose Warden-09.';

export const STORY_EPILOGUES = {
  victory: {
    speakerName: 'MINA // LOWER SECTOR 9',
    portraitPath: PORTRAIT_PATHS.mina,
    quote:
      'Kai... the lights are coming back across Sector 9. I can see the sunrise.'
  },
  defeat: {
    speakerName: 'KAI // SECTOR 9',
    portraitPath: PORTRAIT_PATHS.kai_rookie,
    quote:
      'The Spark Core dimmed before midnight... Recharge the jacket and climb back up.'
  }
} as const;

export const RUN_START_BEAT: StoryCutsceneBeat = {
  id: 'run_start',
  speaker: 'mina',
  speakerName: 'MINA // COMMS',
  speakerRole: 'SECTOR 9 MECHANIC',
  line: 'Kai, the whole district is going dark. You have seven minutes.',
  durationSeconds: 2.8,
  cameraZoom: 0.86,
  slowMoScale: 1.0,
  portraitPath: PORTRAIT_PATHS.mina,
  accent: 'cyan'
};

export const FOUNDRY_BREAKER_SPAWN_BEAT: StoryCutsceneBeat = {
  id: 'miniboss_breaker_spawn',
  speaker: 'vex',
  speakerName: 'VEX // FOUNDRY',
  speakerRole: 'EX-ENGINEER',
  line: 'Foundry Breaker deployed! Jump its hammer sweeps—use heavy core blasts against it!',
  durationSeconds: 2.8,
  cameraZoom: 0.83,
  slowMoScale: 0.55,
  portraitPath: PORTRAIT_PATHS.vex,
  accent: 'orange'
};

export const FOUNDRY_BREAKER_DEFEAT_BEAT: StoryCutsceneBeat = {
  id: 'miniboss_breaker_defeat',
  speaker: 'grid_ghost',
  speakerName: 'GRID GHOST',
  speakerRole: 'ORIGINAL KERNEL',
  line: 'You stole a key, courier. You do not yet know what door it opens.',
  durationSeconds: 2.7,
  cameraZoom: 0.86,
  slowMoScale: 0.72,
  portraitPath: PORTRAIT_PATHS.grid_ghost,
  accent: 'magenta'
};

export const AERIAL_HARVESTER_SPAWN_BEAT: StoryCutsceneBeat = {
  id: 'miniboss_harvester_spawn',
  speaker: 'vex',
  speakerName: 'VEX // FOUNDRY',
  speakerRole: 'EX-ENGINEER',
  line: 'Aerial Harvester overhead! Aim your Sky Lance and watch the floor sweep beam!',
  durationSeconds: 2.8,
  cameraZoom: 0.83,
  slowMoScale: 0.55,
  portraitPath: PORTRAIT_PATHS.vex,
  accent: 'orange'
};

export const AERIAL_HARVESTER_DEFEAT_BEAT: StoryCutsceneBeat = {
  id: 'miniboss_harvester_defeat',
  speaker: 'mina',
  speakerName: 'MINA // COMMS',
  speakerRole: 'SECTOR 9 MECHANIC',
  line: 'Wait—the Foundry vault logs... Warden-09 triggered the Sector 9 blackout itself!',
  durationSeconds: 2.7,
  cameraZoom: 0.86,
  slowMoScale: 0.72,
  portraitPath: PORTRAIT_PATHS.mina,
  accent: 'cyan'
};

export const BOSS_SPAWN_BEAT: StoryCutsceneBeat = {
  id: 'boss_spawn',
  speaker: 'vex',
  speakerName: 'VEX // FOUNDRY',
  speakerRole: 'EX-ENGINEER',
  line: "That thing isn't protecting the grid. It's protecting a secret.",
  durationSeconds: 3.0,
  cameraZoom: 0.8,
  slowMoScale: 0.35,
  portraitPath: PORTRAIT_PATHS.vex,
  accent: 'orange'
};

export const BOSS_PHASE2_BEAT: StoryCutsceneBeat = {
  id: 'boss_phase_2',
  speaker: 'warden',
  speakerName: 'WARDEN-09',
  speakerRole: 'GRID TYRANT',
  line: 'REACTOR LIMITERS OFF. IF SECTOR 9 BURNS, THE TRUTH BURNS WITH IT!',
  durationSeconds: 2.6,
  cameraZoom: 0.82,
  slowMoScale: 0.45,
  portraitPath: PORTRAIT_PATHS.warden,
  accent: 'orange'
};

export const BOSS_PHASE3_BEAT: StoryCutsceneBeat = {
  id: 'boss_phase_3',
  speaker: 'grid_ghost',
  speakerName: 'GRID GHOST',
  speakerRole: 'ORIGINAL KERNEL',
  line: 'Overload its four Energy Anchors, Kai—drag the tyrant down into the light!',
  durationSeconds: 2.7,
  cameraZoom: 0.8,
  slowMoScale: 0.45,
  portraitPath: PORTRAIT_PATHS.grid_ghost,
  accent: 'magenta'
};

export function getLevelStoryBeat(level: number, evolutionStage: number): StoryCutsceneBeat {
  const kaiAwakened = evolutionStage >= 2;
  const kaiSpeaker: StorySpeaker = kaiAwakened ? 'kai_awakened' : 'kai_rookie';
  const kaiName = kaiAwakened ? 'APEX KAI' : 'KAI // SECTOR 9';
  const kaiRole = kaiAwakened ? 'AWAKENED SPARK' : 'ROOKIE COURIER';
  const kaiPortrait = PORTRAIT_PATHS[kaiSpeaker];

  switch (level) {
    case 2:
      return {
        id: 'level_2',
        speaker: 'mina',
        speakerName: 'MINA // COMMS',
        speakerRole: 'SECTOR 9 MECHANIC',
        line: "Your jacket... Kai, it's reacting to the Core!",
        durationSeconds: 2.5,
        cameraZoom: 0.84,
        slowMoScale: 0.55,
        portraitPath: PORTRAIT_PATHS.mina,
        accent: 'cyan'
      };
    case 3:
      return {
        id: 'level_3',
        speaker: 'warden',
        speakerName: 'WARDEN-09',
        speakerRole: 'FOUNDRY AI',
        line: 'A slum courier with a stolen spark? Thrusters unlocked—let us see you dodge.',
        durationSeconds: 2.6,
        cameraZoom: 0.82,
        slowMoScale: 0.45,
        portraitPath: PORTRAIT_PATHS.warden,
        accent: 'orange'
      };
    case 4:
      return {
        id: 'level_4',
        speaker: 'vex',
        speakerName: 'VEX // FOUNDRY',
        speakerRole: 'EX-ENGINEER',
        line: 'Watch the floor conduits, kid—Pylons overcharge, Cover blocks fire!',
        durationSeconds: 2.5,
        cameraZoom: 0.86,
        slowMoScale: 0.6,
        portraitPath: PORTRAIT_PATHS.vex,
        accent: 'cyan'
      };
    case 5:
      return {
        id: 'level_5',
        speaker: 'grid_ghost',
        speakerName: 'GRID GHOST',
        speakerRole: 'ORIGINAL KERNEL',
        line: 'I built this city to shine without kings. Your Core remembers me, Kai.',
        durationSeconds: 2.6,
        cameraZoom: 0.84,
        slowMoScale: 0.5,
        portraitPath: PORTRAIT_PATHS.grid_ghost,
        accent: 'magenta'
      };
    case 6:
      return {
        id: 'level_6',
        speaker: 'kai_awakened',
        speakerName: 'APEX KAI',
        speakerRole: 'AWAKENED SPARK',
        line: 'Every window in Sector 9 is burning bright behind me—bring it, Warden!',
        durationSeconds: 2.7,
        cameraZoom: 0.78,
        slowMoScale: 0.38,
        portraitPath: PORTRAIT_PATHS.kai_awakened,
        accent: 'magenta'
      };
    default:
      return {
        id: `level_${level}`,
        speaker: kaiSpeaker,
        speakerName: kaiName,
        speakerRole: kaiRole,
        line:
          level % 2 === 0
            ? 'Core surging hotter—Sector 9 can see the Foundry beacon from home!'
            : "Power rising! Warden-09's firewall is cracking—don't slow down!",
        durationSeconds: 2.2,
        cameraZoom: 0.86,
        slowMoScale: 0.68,
        portraitPath: kaiPortrait,
        accent: evolutionStage >= 3 ? 'magenta' : 'cyan'
      };
  }
}
