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
  warden: './assets/portraits/warden-09.png'
};

export const MENU_PREMISE =
  "Sector 9's backup dies in 07:00. Climb the Neon Foundry, defeat Warden-09, and bring back the lights.";

export const STORY_EPILOGUES = {
  victory: {
    speakerName: 'APEX KAI // SECTOR 9',
    portraitPath: PORTRAIT_PATHS.kai_awakened,
    quote:
      'Warden-09 is offline. Across Lower Sector 9, every streetlamp floods back on—Mina is safe.'
  },
  defeat: {
    speakerName: 'KAI // SECTOR 9',
    portraitPath: PORTRAIT_PATHS.kai_rookie,
    quote:
      'The Spark Core dimmed before midnight... Recharge the suit and climb back up for Sector 9.'
  }
} as const;

export const RUN_START_BEAT: StoryCutsceneBeat = {
  id: 'run_start',
  speaker: 'kai_rookie',
  speakerName: 'KAI // SECTOR 9',
  speakerRole: 'ROOKIE COURIER',
  line: "Backup power dies in 7 minutes. Hang on, Mina—I'm taking Warden-09 offline!",
  durationSeconds: 2.8,
  cameraZoom: 0.86,
  slowMoScale: 1.0,
  portraitPath: PORTRAIT_PATHS.kai_rookie,
  accent: 'cyan'
};

export const BOSS_SPAWN_BEAT: StoryCutsceneBeat = {
  id: 'boss_spawn',
  speaker: 'warden',
  speakerName: 'WARDEN-09',
  speakerRole: 'GRID TYRANT',
  line: 'I AM THE GRID. WITHOUT ME, SECTOR 9 FREEZES IN THE DARK!',
  durationSeconds: 3.0,
  cameraZoom: 0.8,
  slowMoScale: 0.35,
  portraitPath: PORTRAIT_PATHS.warden,
  accent: 'orange'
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
        speaker: kaiSpeaker,
        speakerName: kaiName,
        speakerRole: kaiRole,
        line: "The Spark Core is bonding with my jacket—I'm not just a repair kid anymore!",
        durationSeconds: 2.5,
        cameraZoom: 0.84,
        slowMoScale: 0.55,
        portraitPath: kaiPortrait,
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
        speaker: kaiSpeaker,
        speakerName: kaiName,
        speakerRole: kaiRole,
        line: "Look below—Sector 9's streetlamps are flickering back on! Keep pushing!",
        durationSeconds: 2.5,
        cameraZoom: 0.86,
        slowMoScale: 0.6,
        portraitPath: kaiPortrait,
        accent: 'cyan'
      };
    case 5:
      return {
        id: 'level_5',
        speaker: 'warden',
        speakerName: 'WARDEN-09',
        speakerRole: 'FOUNDRY AI',
        line: 'Deploying Dread-Eye gunships overhead. Your little spark dies in the sky.',
        durationSeconds: 2.6,
        cameraZoom: 0.84,
        slowMoScale: 0.5,
        portraitPath: PORTRAIT_PATHS.warden,
        accent: 'orange'
      };
    case 6:
      return {
        id: 'level_6',
        speaker: 'kai_awakened',
        speakerName: 'APEX KAI',
        speakerRole: 'AWAKENED SPARK',
        line: 'Full resonance! Every window in Sector 9 is lit behind me—bring it!',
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
