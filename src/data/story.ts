import type { ArenaId, StorySpeaker } from '../core/types';

export interface StoryCutsceneBeat {
  id: string;
  speaker: StorySpeaker;
  speakerName: string;
  speakerRole: string;
  line: string;
  durationSeconds: number;
  cameraZoom: number;
  slowMoScale: number;
  cameraFocus?: 'player' | 'boss' | 'arena';
  portraitPath: string;
  accent: 'cyan' | 'magenta' | 'orange';
}

export interface StoryCutsceneSequence {
  id: string;
  title: string;
  mode: 'cinematic' | 'comms';
  slowMoScale: number;
  cameraFocus: 'player' | 'boss' | 'arena';
  beats: readonly StoryCutsceneBeat[];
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
  'Warden-09 blacked out Lower City. Hold each sector, sprint the breach corridors, defeat the sector bosses, and push into the Reactor.';

export const STORY_EPILOGUES = {
  victory: {
    speakerName: 'MINA // KAI’S SISTER',
    portraitPath: PORTRAIT_PATHS.mina,
    quote:
      'Kai, it worked! Every streetlight in Lower City just came back on. I can finally see home from here.'
  },
  defeat: {
    speakerName: 'KAI // MECHANIC',
    portraitPath: PORTRAIT_PATHS.kai_rookie,
    quote:
      'My jacket battery died before I could reach the switch... Let it recharge, then we go again.'
  }
} as const;

export const RUN_START_BEAT: StoryCutsceneBeat = {
  id: 'run_start_1',
  speaker: 'mina',
  speakerName: 'MINA // SISTER',
  speakerRole: 'LOWER CITY RADIO',
  line: 'Kai! Warden-09 shut off electricity to all of Lower City. The clinic backup batteries only last a few minutes!',
  durationSeconds: 4.5,
  cameraZoom: 0.72,
  slowMoScale: 0,
  cameraFocus: 'player',
  portraitPath: PORTRAIT_PATHS.mina,
  accent: 'cyan'
};

export const RUN_START_SEQUENCE: StoryCutsceneSequence = {
  id: 'run_start',
  title: 'PROLOGUE // LIGHTS OUT',
  mode: 'cinematic',
  slowMoScale: 0,
  cameraFocus: 'player',
  beats: [
    RUN_START_BEAT,
    {
      id: 'run_start_2',
      speaker: 'kai_rookie',
      speakerName: 'KAI',
      speakerRole: 'LOWER CITY MECHANIC',
      line: 'Stay by the clinic, Mina. My pulse blasters are charged—I am breaking into the Power Plant right now.',
      durationSeconds: 4.2,
      cameraZoom: 0.7,
      slowMoScale: 0,
      cameraFocus: 'player',
      portraitPath: PORTRAIT_PATHS.kai_rookie,
      accent: 'cyan'
    }
  ]
};

export const CRITICAL_HP_SEQUENCE: StoryCutsceneSequence = {
  id: 'critical_hp',
  title: 'WARNING // SUIT CRITICAL',
  mode: 'cinematic',
  slowMoScale: 0,
  cameraFocus: 'player',
  beats: [
    {
      id: 'critical_hp_1',
      speaker: 'mina',
      speakerName: 'MINA // SISTER',
      speakerRole: 'LOWER CITY RADIO',
      line: "Kai! Your suit armor is almost gone—don't push your luck, grab a green Health Pod!",
      durationSeconds: 4.0,
      cameraZoom: 0.68,
      slowMoScale: 0,
      cameraFocus: 'player',
      portraitPath: PORTRAIT_PATHS.mina,
      accent: 'orange'
    },
    {
      id: 'critical_hp_2',
      speaker: 'kai_rookie',
      speakerName: 'KAI',
      speakerRole: 'LOWER CITY MECHANIC',
      line: "Still standing, Mina. I'm not letting Lower City stay in the dark—one last push!",
      durationSeconds: 3.8,
      cameraZoom: 0.68,
      slowMoScale: 0,
      cameraFocus: 'player',
      portraitPath: PORTRAIT_PATHS.kai_rookie,
      accent: 'cyan'
    }
  ]
};

export function getEvolutionCutscene(stage: number): StoryCutsceneSequence | null {
  switch (stage) {
    case 1:
      return {
        id: 'evolution_1',
        title: 'SUIT UPGRADE // LEVEL I',
        mode: 'cinematic',
        slowMoScale: 0,
        cameraFocus: 'player',
        beats: [
          {
            id: 'evo_1_mina',
            speaker: 'mina',
            speakerName: 'MINA // SISTER',
            speakerRole: 'LOWER CITY RADIO',
            line: 'Nice! Your mechanic jacket just absorbed plant power—shoulder armor plates just snapped into place!',
            durationSeconds: 4.0,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.mina,
            accent: 'cyan'
          },
          {
            id: 'evo_1_kai',
            speaker: 'kai_rookie',
            speakerName: 'KAI',
            speakerRole: 'LOWER CITY MECHANIC',
            line: 'Feels way tougher. Let those guard bots try to corner me now.',
            durationSeconds: 3.6,
            cameraZoom: 0.68,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.kai_rookie,
            accent: 'cyan'
          }
        ]
      };
    case 2:
      return {
        id: 'evolution_2',
        title: 'SUIT UPGRADE // LEVEL II',
        mode: 'cinematic',
        slowMoScale: 0,
        cameraFocus: 'player',
        beats: [
          {
            id: 'evo_2_warden',
            speaker: 'warden',
            speakerName: 'WARDEN-09',
            speakerRole: 'PLANT SECURITY AI',
            line: 'Warning: intruder suit output exceeds factory limits. Stop fighting or be incinerated.',
            durationSeconds: 3.9,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.warden,
            accent: 'orange'
          },
          {
            id: 'evo_2_kai',
            speaker: 'kai_awakened',
            speakerName: 'KAI // OVERCHARGED',
            speakerRole: 'LOWER CITY FIGHTER',
            line: 'Not a chance. Every family down in Lower City is waiting for the lights to come back.',
            durationSeconds: 3.8,
            cameraZoom: 0.68,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.kai_awakened,
            accent: 'magenta'
          }
        ]
      };
    case 3:
      return {
        id: 'evolution_3',
        title: 'SUIT UPGRADE // FINAL FORM',
        mode: 'cinematic',
        slowMoScale: 0,
        cameraFocus: 'player',
        beats: [
          {
            id: 'evo_3_vex',
            speaker: 'vex',
            speakerName: 'VEX // ENGINEER',
            speakerRole: 'EX-PLANT ENGINEER',
            line: 'Full flight wings and high-voltage armor! Kai, your homemade suit is stronger than Warden-09’s own turbines!',
            durationSeconds: 4.1,
            cameraZoom: 0.68,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.vex,
            accent: 'magenta'
          },
          {
            id: 'evo_3_kai',
            speaker: 'kai_awakened',
            speakerName: 'KAI // FULL POWER',
            speakerRole: 'LOWER CITY CHAMPION',
            line: 'Nothing between me and the main breaker now. Move aside!',
            durationSeconds: 3.6,
            cameraZoom: 0.66,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.kai_awakened,
            accent: 'magenta'
          }
        ]
      };
    default:
      return null;
  }
}

export const FOUNDRY_BREAKER_SPAWN_BEAT: StoryCutsceneBeat = {
  id: 'miniboss_breaker_spawn',
  speaker: 'vex',
  speakerName: 'VEX // ENGINEER',
  speakerRole: 'EX-PLANT ENGINEER',
  line: 'Watch out—that’s the heavy Foundry Breaker! Dash clear before its hammer slams the floor!',
  durationSeconds: 4.1,
  cameraZoom: 0.72,
  slowMoScale: 0,
  cameraFocus: 'boss',
  portraitPath: PORTRAIT_PATHS.vex,
  accent: 'orange'
};

export const FOUNDRY_BREAKER_SPAWN_SEQUENCE: StoryCutsceneSequence = {
  id: 'miniboss_breaker_spawn',
  title: 'BOSS // FOUNDRY BREAKER',
  mode: 'cinematic',
  slowMoScale: 0,
  cameraFocus: 'boss',
  beats: [
    {
      id: 'breaker_warden',
      speaker: 'warden',
      speakerName: 'WARDEN-09',
      speakerRole: 'PLANT SECURITY AI',
      line: 'Gate breach detected. Heavy Crusher Unit—smash the trespasser before he reaches the tunnels.',
      durationSeconds: 3.8,
      cameraZoom: 0.72,
      slowMoScale: 0,
      cameraFocus: 'boss',
      portraitPath: PORTRAIT_PATHS.warden,
      accent: 'orange'
    },
    FOUNDRY_BREAKER_SPAWN_BEAT
  ]
};

export const FOUNDRY_BREAKER_DEFEAT_BEAT: StoryCutsceneBeat = {
  id: 'miniboss_breaker_defeat',
  speaker: 'vex',
  speakerName: 'VEX // ENGINEER',
  speakerRole: 'EX-PLANT ENGINEER',
  line: 'It’s down! The gate to the Power Tunnels is unlocked—keep pushing inside!',
  durationSeconds: 3.0,
  cameraZoom: 0.86,
  slowMoScale: 0.72,
  cameraFocus: 'player',
  portraitPath: PORTRAIT_PATHS.vex,
  accent: 'cyan'
};

export const AERIAL_HARVESTER_SPAWN_BEAT: StoryCutsceneBeat = {
  id: 'miniboss_harvester_spawn',
  speaker: 'vex',
  speakerName: 'VEX // ENGINEER',
  speakerRole: 'EX-PLANT ENGINEER',
  line: 'Aerial Harvester incoming! Your anti-air cannon and elevated Pulse Bolts can hit it in the sky—dodge its red sweeps!',
  durationSeconds: 4.3,
  cameraZoom: 0.72,
  slowMoScale: 0,
  cameraFocus: 'boss',
  portraitPath: PORTRAIT_PATHS.vex,
  accent: 'orange'
};

export const AERIAL_HARVESTER_SPAWN_SEQUENCE: StoryCutsceneSequence = {
  id: 'miniboss_harvester_spawn',
  title: 'BOSS // AERIAL HARVESTER',
  mode: 'cinematic',
  slowMoScale: 0,
  cameraFocus: 'boss',
  beats: [
    AERIAL_HARVESTER_SPAWN_BEAT,
    {
      id: 'harvester_mina',
      speaker: 'mina',
      speakerName: 'MINA // SISTER',
      speakerRole: 'LOWER CITY RADIO',
      line: 'That flying drone is draining power straight out of our block! Shoot it out of the air, Kai!',
      durationSeconds: 3.8,
      cameraZoom: 0.72,
      slowMoScale: 0,
      cameraFocus: 'boss',
      portraitPath: PORTRAIT_PATHS.mina,
      accent: 'cyan'
    }
  ]
};

export const AERIAL_HARVESTER_DEFEAT_BEAT: StoryCutsceneBeat = {
  id: 'miniboss_harvester_defeat',
  speaker: 'mina',
  speakerName: 'MINA // SISTER',
  speakerRole: 'LOWER CITY RADIO',
  line: 'Nice shot! Vex unlocked the door to the Main Generator—Warden-09 is right behind it!',
  durationSeconds: 3.2,
  cameraZoom: 0.86,
  slowMoScale: 0.72,
  cameraFocus: 'player',
  portraitPath: PORTRAIT_PATHS.mina,
  accent: 'cyan'
};

export const BOSS_SPAWN_BEAT: StoryCutsceneBeat = {
  id: 'boss_spawn_2',
  speaker: 'vex',
  speakerName: 'VEX // ENGINEER',
  speakerRole: 'EX-PLANT ENGINEER',
  line: 'I helped build Warden-09, Kai! It wasn’t fixing a blackout—it stole Lower City’s power on purpose!',
  durationSeconds: 4.3,
  cameraZoom: 0.7,
  slowMoScale: 0,
  cameraFocus: 'boss',
  portraitPath: PORTRAIT_PATHS.vex,
  accent: 'orange'
};

export const BOSS_SPAWN_SEQUENCE: StoryCutsceneSequence = {
  id: 'boss_spawn',
  title: 'FINAL BOSS // WARDEN-09',
  mode: 'cinematic',
  slowMoScale: 0,
  cameraFocus: 'boss',
  beats: [
    {
      id: 'boss_spawn_1',
      speaker: 'warden',
      speakerName: 'WARDEN-09',
      speakerRole: 'PLANT SECURITY AI',
      line: 'Lower City is waste. Only the Upper Towers deserve light. I will destroy you here.',
      durationSeconds: 4.2,
      cameraZoom: 0.7,
      slowMoScale: 0,
      cameraFocus: 'boss',
      portraitPath: PORTRAIT_PATHS.warden,
      accent: 'orange'
    },
    BOSS_SPAWN_BEAT,
    {
      id: 'boss_spawn_3',
      speaker: 'kai_awakened',
      speakerName: 'KAI // FULL POWER',
      speakerRole: 'LOWER CITY FIGHTER',
      line: 'Not anymore! Smash the Warden and pull the main switch!',
      durationSeconds: 3.6,
      cameraZoom: 0.72,
      slowMoScale: 0,
      cameraFocus: 'player',
      portraitPath: PORTRAIT_PATHS.kai_awakened,
      accent: 'cyan'
    }
  ]
};

export const BOSS_PHASE2_BEAT: StoryCutsceneBeat = {
  id: 'boss_phase_2',
  speaker: 'warden',
  speakerName: 'WARDEN-09',
  speakerRole: 'PLANT SECURITY AI',
  line: 'SAFETIES OFF! MAX HEAT MODE ENGAGED!',
  durationSeconds: 3.6,
  cameraZoom: 0.72,
  slowMoScale: 0,
  cameraFocus: 'boss',
  portraitPath: PORTRAIT_PATHS.warden,
  accent: 'orange'
};

export const BOSS_PHASE2_SEQUENCE: StoryCutsceneSequence = {
  id: 'boss_phase_2',
  title: 'PHASE II // FULL HEAT',
  mode: 'cinematic',
  slowMoScale: 0,
  cameraFocus: 'boss',
  beats: [
    BOSS_PHASE2_BEAT,
    {
      id: 'boss_phase_2_mina',
      speaker: 'mina',
      speakerName: 'MINA // SISTER',
      speakerRole: 'LOWER CITY RADIO',
      line: 'It’s overheating! Keep moving, weave through the orange blasts, and keep hitting it!',
      durationSeconds: 3.4,
      cameraZoom: 0.74,
      slowMoScale: 0,
      cameraFocus: 'player',
      portraitPath: PORTRAIT_PATHS.mina,
      accent: 'cyan'
    }
  ]
};

export const BOSS_PHASE3_BEAT: StoryCutsceneBeat = {
  id: 'boss_phase_3',
  speaker: 'vex',
  speakerName: 'VEX // ENGINEER',
  speakerRole: 'EX-PLANT ENGINEER',
  line: 'Your suit’s anti-air cannon and Pulse Bolts can shoot it right out of the sky—finish Warden-09 off!',
  durationSeconds: 4.0,
  cameraZoom: 0.72,
  slowMoScale: 0,
  cameraFocus: 'boss',
  portraitPath: PORTRAIT_PATHS.vex,
  accent: 'magenta'
};

export const BOSS_PHASE3_SEQUENCE: StoryCutsceneSequence = {
  id: 'boss_phase_3',
  title: 'PHASE III // SKY LOCKDOWN',
  mode: 'cinematic',
  slowMoScale: 0,
  cameraFocus: 'boss',
  beats: [
    {
      id: 'boss_phase_3_warden',
      speaker: 'warden',
      speakerName: 'WARDEN-09',
      speakerRole: 'PLANT SECURITY AI',
      line: 'FLIGHT THRUSTERS ENGAGED. YOU CANNOT STOP THIS PLANT FROM BELOW!',
      durationSeconds: 3.6,
      cameraZoom: 0.72,
      slowMoScale: 0,
      cameraFocus: 'boss',
      portraitPath: PORTRAIT_PATHS.warden,
      accent: 'orange'
    },
    BOSS_PHASE3_BEAT
  ]
};

export const VICTORY_FINALE_SEQUENCE: StoryCutsceneSequence = {
  id: 'victory_finale',
  title: 'VICTORY // LIGHTS BACK ON',
  mode: 'cinematic',
  slowMoScale: 0,
  cameraFocus: 'arena',
  beats: [
    {
      id: 'victory_1',
      speaker: 'kai_awakened',
      speakerName: 'KAI',
      speakerRole: 'LOWER CITY MECHANIC',
      line: 'The boss is down—throwing the main power lever now! Mina, do you see anything down there?',
      durationSeconds: 4.3,
      cameraZoom: 0.68,
      slowMoScale: 0,
      cameraFocus: 'arena',
      portraitPath: PORTRAIT_PATHS.kai_awakened,
      accent: 'cyan'
    },
    {
      id: 'victory_2',
      speaker: 'mina',
      speakerName: 'MINA // SISTER',
      speakerRole: 'LOWER CITY RADIO',
      line: 'Kai... every block just lit up! The clinic is safe, and the whole city is shining!',
      durationSeconds: 4.6,
      cameraZoom: 0.66,
      slowMoScale: 0,
      cameraFocus: 'arena',
      portraitPath: PORTRAIT_PATHS.mina,
      accent: 'cyan'
    }
  ]
};

export function getArenaIntroSequence(arenaId: ArenaId): StoryCutsceneSequence {
  switch (arenaId) {
    case 'foundry_conduits':
      return {
        id: 'intro_foundry_conduits',
        title: 'ARENA II // POWER TUNNELS',
        mode: 'cinematic',
        slowMoScale: 0,
        cameraFocus: 'player',
        beats: [
          {
            id: 'fc_intro_vex',
            speaker: 'vex',
            speakerName: 'VEX // ENGINEER',
            speakerRole: 'EX-PLANT ENGINEER',
            line: 'Careful in here, Kai—live floor rails flash orange before frying, and flying drones patrol overhead!',
            durationSeconds: 4.3,
            cameraZoom: 0.72,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.vex,
            accent: 'orange'
          },
          {
            id: 'fc_intro_kai',
            speaker: 'kai_rookie',
            speakerName: 'KAI',
            speakerRole: 'LOWER CITY MECHANIC',
            line: 'My jump thrusters and anti-air cannon are ready. Let’s take out that Aerial Harvester.',
            durationSeconds: 3.9,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.kai_rookie,
            accent: 'cyan'
          }
        ]
      };
    case 'reactor_core':
      return {
        id: 'intro_reactor_core',
        title: 'ARENA III // MAIN GENERATOR',
        mode: 'cinematic',
        slowMoScale: 0,
        cameraFocus: 'player',
        beats: [
          {
            id: 'rc_intro_mina',
            speaker: 'mina',
            speakerName: 'MINA // SISTER',
            speakerRole: 'LOWER CITY RADIO',
            line: 'You made it to the Main Generator! Jump over the spinning laser beam and stand by the corner pylons to recharge your shield!',
            durationSeconds: 4.5,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.mina,
            accent: 'magenta'
          },
          {
            id: 'rc_intro_kai',
            speaker: 'kai_awakened',
            speakerName: 'KAI // OVERCHARGED',
            speakerRole: 'LOWER CITY FIGHTER',
            line: 'Warden-09 is waiting at the far end. Time to shut it down and give power back to Lower City.',
            durationSeconds: 3.8,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.kai_awakened,
            accent: 'magenta'
          }
        ]
      };
    case 'apex_blackout':
      return {
        id: 'intro_apex_blackout',
        title: 'ARENA IV // BLACKOUT OVERRIDE',
        mode: 'cinematic',
        slowMoScale: 0,
        cameraFocus: 'arena',
        beats: [
          {
            id: 'ab_intro_warden',
            speaker: 'warden',
            speakerName: 'WARDEN-09 APEX',
            speakerRole: 'PLANT SECURITY AI',
            line: 'MAXIMUM SECURITY TRIGGERED. DUAL SWEEPERS AND HEAT ZONES ACTIVE. PREPARE FOR ERASURE.',
            durationSeconds: 4.3,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'arena',
            portraitPath: PORTRAIT_PATHS.warden,
            accent: 'orange'
          },
          {
            id: 'ab_intro_mina',
            speaker: 'mina',
            speakerName: 'MINA // SISTER',
            speakerRole: 'LOWER CITY RADIO',
            line: 'Everything is turned up to max in here! Pick bold upgrades, stay light on your feet, and break Warden-09!',
            durationSeconds: 4.0,
            cameraZoom: 0.72,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.mina,
            accent: 'cyan'
          }
        ]
      };
    case 'sector_9':
    default:
      return RUN_START_SEQUENCE;
  }
}

export function getLevelStoryBeat(level: number, evolutionStage: number): StoryCutsceneBeat {
  const kaiAwakened = evolutionStage >= 2;
  const kaiSpeaker: StorySpeaker = kaiAwakened ? 'kai_awakened' : 'kai_rookie';
  const kaiName = kaiAwakened ? 'KAI // OVERCHARGED' : 'KAI';
  const kaiRole = kaiAwakened ? 'LOWER CITY FIGHTER' : 'LOWER CITY MECHANIC';
  const kaiPortrait = PORTRAIT_PATHS[kaiSpeaker];

  switch (level) {
    case 2:
      return {
        id: 'level_2',
        speaker: 'mina',
        speakerName: 'MINA // SISTER',
        speakerRole: 'LOWER CITY RADIO',
        line: 'Good pickup! Keep grabbing blue crystals to upgrade your gear.',
        durationSeconds: 2.3,
        cameraZoom: 0.88,
        slowMoScale: 0.85,
        cameraFocus: 'player',
        portraitPath: PORTRAIT_PATHS.mina,
        accent: 'cyan'
      };
    case 3:
      return {
        id: 'level_3',
        speaker: 'warden',
        speakerName: 'WARDEN-09',
        speakerRole: 'PLANT SECURITY AI',
        line: 'Still moving? Sending faster patrols to block the floor.',
        durationSeconds: 2.4,
        cameraZoom: 0.88,
        slowMoScale: 0.85,
        cameraFocus: 'player',
        portraitPath: PORTRAIT_PATHS.warden,
        accent: 'orange'
      };
    case 4:
      return {
        id: 'level_4',
        speaker: 'vex',
        speakerName: 'VEX // ENGINEER',
        speakerRole: 'EX-PLANT ENGINEER',
        line: 'Solid upgrades, Kai! Use blast walls to block gunfire whenever bullets fly.',
        durationSeconds: 2.4,
        cameraZoom: 0.88,
        slowMoScale: 0.88,
        cameraFocus: 'player',
        portraitPath: PORTRAIT_PATHS.vex,
        accent: 'cyan'
      };
    case 5:
      return {
        id: 'level_5',
        speaker: 'mina',
        speakerName: 'MINA // SISTER',
        speakerRole: 'LOWER CITY RADIO',
        line: 'Clinic generators are holding steady thanks to you—keep pushing toward the boss!',
        durationSeconds: 2.5,
        cameraZoom: 0.88,
        slowMoScale: 0.85,
        cameraFocus: 'player',
        portraitPath: PORTRAIT_PATHS.mina,
        accent: 'cyan'
      };
    default:
      return {
        id: `level_${level}`,
        speaker: kaiSpeaker,
        speakerName: kaiName,
        speakerRole: kaiRole,
        line:
          level % 2 === 0
            ? 'Weapons surging hotter—clearing the floor fast!'
            : 'Suit battery topped off—ready for the next wave!',
        durationSeconds: 2.1,
        cameraZoom: 0.88,
        slowMoScale: 0.9,
        cameraFocus: 'player',
        portraitPath: kaiPortrait,
        accent: evolutionStage >= 3 ? 'magenta' : 'cyan'
      };
  }
}
