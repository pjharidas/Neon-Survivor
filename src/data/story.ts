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
  title: 'CHAPTER I // LIGHTS OUT',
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
      line: 'I rebuilt Dad’s old Pulse Blaster right into my jacket glove. Tell the clinic to hang on—I’m breaking the Outskirts Gate open.',
      durationSeconds: 4.3,
      cameraZoom: 0.7,
      slowMoScale: 0,
      cameraFocus: 'player',
      portraitPath: PORTRAIT_PATHS.kai_rookie,
      accent: 'cyan'
    },
    {
      id: 'run_start_3',
      speaker: 'vex',
      speakerName: 'VEX // ENGINEER',
      speakerRole: 'EX-PLANT ENGINEER',
      line: 'Kai, it’s Vex on your dad’s old band! Hold the Gate yard until I crack the North Skybridge locks—then sprint straight through!',
      durationSeconds: 4.3,
      cameraZoom: 0.72,
      slowMoScale: 0,
      cameraFocus: 'arena',
      portraitPath: PORTRAIT_PATHS.vex,
      accent: 'orange'
    },
    {
      id: 'run_start_4',
      speaker: 'grid_ghost',
      speakerName: 'GRID GHOST',
      speakerRole: 'UNDERGROUND CABLE HACKER',
      line: 'Telemetry spliced. I’m masking your signature for forty seconds—keep your gun hot and aim with everything you’ve got.',
      durationSeconds: 3.9,
      cameraZoom: 0.7,
      slowMoScale: 0,
      cameraFocus: 'player',
      portraitPath: PORTRAIT_PATHS.grid_ghost,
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
      line: 'Sector breach verified. Deploying Foundry Breaker—crush the mechanic before the Skybridge seals open.',
      durationSeconds: 3.8,
      cameraZoom: 0.72,
      slowMoScale: 0,
      cameraFocus: 'boss',
      portraitPath: PORTRAIT_PATHS.warden,
      accent: 'orange'
    },
    FOUNDRY_BREAKER_SPAWN_BEAT,
    {
      id: 'breaker_kai',
      speaker: 'kai_rookie',
      speakerName: 'KAI',
      speakerRole: 'LOWER CITY MECHANIC',
      line: 'Twice my size and twice as loud... good thing Dad’s blueprints left its smelter vents wide open!',
      durationSeconds: 3.6,
      cameraZoom: 0.72,
      slowMoScale: 0,
      cameraFocus: 'player',
      portraitPath: PORTRAIT_PATHS.kai_rookie,
      accent: 'cyan'
    }
  ]
};

export const FOUNDRY_BREAKER_PHASE2_BEAT: StoryCutsceneBeat = {
  id: 'breaker_phase2',
  speaker: 'vex',
  speakerName: 'VEX // ENGINEER',
  speakerRole: 'EX-PLANT ENGINEER',
  line: 'Armor cracked! Foundry Breaker is venting emergency steam—watch its faster hydraulic charges!',
  durationSeconds: 3.0,
  cameraZoom: 0.85,
  slowMoScale: 0.82,
  cameraFocus: 'boss',
  portraitPath: PORTRAIT_PATHS.vex,
  accent: 'orange'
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
      line: 'That hovering siphon is stealing every amp straight out of our clinic! Blast it out of the Foundry!',
      durationSeconds: 3.9,
      cameraZoom: 0.72,
      slowMoScale: 0,
      cameraFocus: 'boss',
      portraitPath: PORTRAIT_PATHS.mina,
      accent: 'cyan'
    },
    {
      id: 'harvester_ghost',
      speaker: 'grid_ghost',
      speakerName: 'GRID GHOST',
      speakerRole: 'UNDERGROUND CABLE HACKER',
      line: 'I’ve unlocked Sky Lance auto-tracking on your glove. Stay behind cover pillars when it sweeps!',
      durationSeconds: 3.7,
      cameraZoom: 0.72,
      slowMoScale: 0,
      cameraFocus: 'player',
      portraitPath: PORTRAIT_PATHS.grid_ghost,
      accent: 'magenta'
    }
  ]
};

export const AERIAL_HARVESTER_PHASE2_BEAT: StoryCutsceneBeat = {
  id: 'harvester_phase2',
  speaker: 'mina',
  speakerName: 'MINA // SISTER',
  speakerRole: 'LOWER CITY RADIO',
  line: 'Turbines destabilizing! Watch out—it’s calling extra Sentry drones into the chamber!',
  durationSeconds: 3.0,
  cameraZoom: 0.85,
  slowMoScale: 0.82,
  cameraFocus: 'boss',
  portraitPath: PORTRAIT_PATHS.mina,
  accent: 'magenta'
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
      line: 'Lower City burns wattage without profit. The Upper Towers paid for eternal daylight. Your mechanic’s rebellion ends here.',
      durationSeconds: 4.3,
      cameraZoom: 0.7,
      slowMoScale: 0,
      cameraFocus: 'boss',
      portraitPath: PORTRAIT_PATHS.warden,
      accent: 'orange'
    },
    BOSS_SPAWN_BEAT,
    {
      id: 'boss_spawn_mina',
      speaker: 'mina',
      speakerName: 'MINA // SISTER',
      speakerRole: 'LOWER CITY RADIO',
      line: 'Half the neighborhood can hear the reactor shaking—we’re all counting on you, brother!',
      durationSeconds: 3.8,
      cameraZoom: 0.72,
      slowMoScale: 0,
      cameraFocus: 'player',
      portraitPath: PORTRAIT_PATHS.mina,
      accent: 'cyan'
    },
    {
      id: 'boss_spawn_3',
      speaker: 'kai_awakened',
      speakerName: 'KAI // FULL POWER',
      speakerRole: 'LOWER CITY FIGHTER',
      line: 'Light belongs to everyone down below! Time to melt your core and throw the main breaker!',
      durationSeconds: 3.7,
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
      line: 'Warden-09’s lock is shattered! Gripping the main breaker handle—sending full megawatts back to Sector 9 now!',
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
      line: 'Kai... every single block just burst into neon! Clinic monitors are roaring back—everyone down here is cheering!',
      durationSeconds: 4.5,
      cameraZoom: 0.66,
      slowMoScale: 0,
      cameraFocus: 'arena',
      portraitPath: PORTRAIT_PATHS.mina,
      accent: 'cyan'
    },
    {
      id: 'victory_3',
      speaker: 'vex',
      speakerName: 'VEX // ENGINEER',
      speakerRole: 'EX-PLANT ENGINEER',
      line: 'Your dad would’ve been proud, kid. You rebuilt his scrap blaster and beat the fortress he spent ten years fearing.',
      durationSeconds: 4.2,
      cameraZoom: 0.7,
      slowMoScale: 0,
      cameraFocus: 'player',
      portraitPath: PORTRAIT_PATHS.vex,
      accent: 'orange'
    },
    {
      id: 'victory_4',
      speaker: 'grid_ghost',
      speakerName: 'GRID GHOST',
      speakerRole: 'UNDERGROUND CABLE HACKER',
      line: 'Root access transferred to Lower City Commons. The grid belongs to the streets again, survivor.',
      durationSeconds: 4.0,
      cameraZoom: 0.68,
      slowMoScale: 0,
      cameraFocus: 'arena',
      portraitPath: PORTRAIT_PATHS.grid_ghost,
      accent: 'magenta'
    }
  ]
};

export function getArenaIntroSequence(arenaId: ArenaId): StoryCutsceneSequence {
  switch (arenaId) {
    case 'foundry_conduits':
      return {
        id: 'intro_foundry_conduits',
        title: 'CHAPTER II // MOLTEN FORGE TUNNELS',
        mode: 'cinematic',
        slowMoScale: 0,
        cameraFocus: 'player',
        beats: [
          {
            id: 'fc_intro_vex',
            speaker: 'vex',
            speakerName: 'VEX // ENGINEER',
            speakerRole: 'EX-PLANT ENGINEER',
            line: 'Welcome to the Smelting Tunnels. Your father and I wired these furnaces before Warden-09 hijacked the control room.',
            durationSeconds: 4.3,
            cameraZoom: 0.72,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.vex,
            accent: 'orange'
          },
          {
            id: 'fc_intro_ghost',
            speaker: 'grid_ghost',
            speakerName: 'GRID GHOST',
            speakerRole: 'UNDERGROUND CABLE HACKER',
            line: 'Heat rails flash amber before firing—use Jump (Tab) to vault beams and grab the speed pads along the catwalk.',
            durationSeconds: 4.1,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'arena',
            portraitPath: PORTRAIT_PATHS.grid_ghost,
            accent: 'cyan'
          },
          {
            id: 'fc_intro_mina',
            speaker: 'mina',
            speakerName: 'MINA // SISTER',
            speakerRole: 'LOWER CITY RADIO',
            line: 'Substation 4 lights already flickered on! Clear these tunnels and the Aerial Harvester won’t stand a chance.',
            durationSeconds: 3.9,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.mina,
            accent: 'cyan'
          },
          {
            id: 'fc_intro_kai',
            speaker: 'kai_rookie',
            speakerName: 'KAI',
            speakerRole: 'LOWER CITY MECHANIC',
            line: 'Blasters spun up, thrusters hot. Let’s take out that Aerial Harvester!',
            durationSeconds: 3.6,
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
        title: 'CHAPTER III // ULTRAVIOLET CORE',
        mode: 'cinematic',
        slowMoScale: 0,
        cameraFocus: 'player',
        beats: [
          {
            id: 'rc_intro_mina',
            speaker: 'mina',
            speakerName: 'MINA // SISTER',
            speakerRole: 'LOWER CITY RADIO',
            line: 'Two whole blocks are lit! You made it to the Ultraviolet Generator—stand beside corner pylons to recharge your shield!',
            durationSeconds: 4.4,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.mina,
            accent: 'magenta'
          },
          {
            id: 'rc_intro_vex',
            speaker: 'vex',
            speakerName: 'VEX // ENGINEER',
            speakerRole: 'EX-PLANT ENGINEER',
            line: 'Warden-09 lives inside that north vault. It locked Lower City out so Upper Tower skyscrapers never dim for a millisecond.',
            durationSeconds: 4.2,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'arena',
            portraitPath: PORTRAIT_PATHS.vex,
            accent: 'orange'
          },
          {
            id: 'rc_intro_ghost',
            speaker: 'grid_ghost',
            speakerName: 'GRID GHOST',
            speakerRole: 'UNDERGROUND CABLE HACKER',
            line: 'Careful—rotating sweeper lasers and mine weavers guard the Core Run. Take cover behind reinforced walls!',
            durationSeconds: 4.0,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.grid_ghost,
            accent: 'magenta'
          },
          {
            id: 'rc_intro_kai',
            speaker: 'kai_awakened',
            speakerName: 'KAI // OVERCHARGED',
            speakerRole: 'LOWER CITY FIGHTER',
            line: 'We’re ending this blackout tonight. Open the breach lane and bring me Warden-09!',
            durationSeconds: 3.7,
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
        title: 'CHAPTER IV // BLACKOUT OVERRIDE',
        mode: 'cinematic',
        slowMoScale: 0,
        cameraFocus: 'arena',
        beats: [
          {
            id: 'ab_intro_warden',
            speaker: 'warden',
            speakerName: 'WARDEN-09 APEX',
            speakerRole: 'PLANT SECURITY AI',
            line: 'BLACKOUT OVERRIDE INITIATED. DUAL SWEEPERS, THERMAL ZONES, AND APEX PATROLS LOCKED ON TARGET.',
            durationSeconds: 4.2,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'arena',
            portraitPath: PORTRAIT_PATHS.warden,
            accent: 'orange'
          },
          {
            id: 'ab_intro_ghost',
            speaker: 'grid_ghost',
            speakerName: 'GRID GHOST',
            speakerRole: 'UNDERGROUND CABLE HACKER',
            line: 'Security firewalls burnt off my relay—every turret in the Foundry just switched to Crimson Alert!',
            durationSeconds: 3.9,
            cameraZoom: 0.7,
            slowMoScale: 0,
            cameraFocus: 'arena',
            portraitPath: PORTRAIT_PATHS.grid_ghost,
            accent: 'orange'
          },
          {
            id: 'ab_intro_vex',
            speaker: 'vex',
            speakerName: 'VEX // ENGINEER',
            speakerRole: 'EX-PLANT ENGINEER',
            line: 'Every upgrade matters here, Kai. Stack your spinning discs, use pillar cover, and unleash Earthquake when 500 bots fall!',
            durationSeconds: 4.1,
            cameraZoom: 0.72,
            slowMoScale: 0,
            cameraFocus: 'player',
            portraitPath: PORTRAIT_PATHS.vex,
            accent: 'cyan'
          },
          {
            id: 'ab_intro_mina',
            speaker: 'mina',
            speakerName: 'MINA // SISTER',
            speakerRole: 'LOWER CITY RADIO',
            line: 'Win or lose, you’re Lower City’s hero, Kai. Break Warden-09 Apex once and for all!',
            durationSeconds: 3.8,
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

export function getCorridorBreachBeat(arenaId: ArenaId): StoryCutsceneBeat {
  switch (arenaId) {
    case 'foundry_conduits':
      return {
        id: 'corridor_foundry',
        speaker: 'vex',
        speakerName: 'VEX // ENGINEER',
        speakerRole: 'EX-PLANT ENGINEER',
        line: 'Blast Gate 1 cracked open! Sprint the Smelter Catwalk—use cover blocks against aerial ambushes!',
        durationSeconds: 3.2,
        cameraZoom: 0.88,
        slowMoScale: 0.9,
        cameraFocus: 'player',
        portraitPath: PORTRAIT_PATHS.vex,
        accent: 'orange'
      };
    case 'reactor_core':
      return {
        id: 'corridor_reactor',
        speaker: 'grid_ghost',
        speakerName: 'GRID GHOST',
        speakerRole: 'UNDERGROUND CABLE HACKER',
        line: 'Conduit Bridge unlocked! Push north through the defense line straight to Warden-09’s vault!',
        durationSeconds: 3.2,
        cameraZoom: 0.88,
        slowMoScale: 0.9,
        cameraFocus: 'player',
        portraitPath: PORTRAIT_PATHS.grid_ghost,
        accent: 'magenta'
      };
    case 'apex_blackout':
      return {
        id: 'corridor_apex',
        speaker: 'mina',
        speakerName: 'MINA // SISTER',
        speakerRole: 'LOWER CITY RADIO',
        line: 'Crimson Gauntlet is open! Run north, weave through the barricades, and strike the Apex Core!',
        durationSeconds: 3.2,
        cameraZoom: 0.88,
        slowMoScale: 0.9,
        cameraFocus: 'player',
        portraitPath: PORTRAIT_PATHS.mina,
        accent: 'orange'
      };
    case 'sector_9':
    default:
      return {
        id: 'corridor_sector9',
        speaker: 'grid_ghost',
        speakerName: 'GRID GHOST',
        speakerRole: 'UNDERGROUND CABLE HACKER',
        line: 'North Gate unlocked! Sprint up the Skybridge Run—heavy bots ahead, vault or weave around barriers!',
        durationSeconds: 3.2,
        cameraZoom: 0.88,
        slowMoScale: 0.9,
        cameraFocus: 'player',
        portraitPath: PORTRAIT_PATHS.grid_ghost,
        accent: 'cyan'
      };
  }
}

export function getSectorClearedSequence(arenaId: ArenaId): StoryCutsceneSequence {
  if (arenaId === 'sector_9') {
    return {
      id: 'sector_clear_9',
      title: 'SECTOR I CLEARED // POWER RESTORED',
      mode: 'cinematic',
      slowMoScale: 0,
      cameraFocus: 'arena',
      beats: [
        {
          id: 'sc9_mina',
          speaker: 'mina',
          speakerName: 'MINA // SISTER',
          speakerRole: 'LOWER CITY RADIO',
          line: 'Clinic emergency lights just stabilized! You restored the Outskirts relay—get through that green portal into the Tunnels!',
          durationSeconds: 4.1,
          cameraZoom: 0.7,
          slowMoScale: 0,
          cameraFocus: 'arena',
          portraitPath: PORTRAIT_PATHS.mina,
          accent: 'cyan'
        },
        {
          id: 'sc9_kai',
          speaker: 'kai_rookie',
          speakerName: 'KAI',
          speakerRole: 'LOWER CITY MECHANIC',
          line: 'That’s just sector one. Stepping through to the Power Tunnels—don’t go anywhere, Mina!',
          durationSeconds: 3.6,
          cameraZoom: 0.72,
          slowMoScale: 0,
          cameraFocus: 'player',
          portraitPath: PORTRAIT_PATHS.kai_rookie,
          accent: 'cyan'
        }
      ]
    };
  }
  return {
    id: 'sector_clear_fc',
    title: 'SECTOR II CLEARED // CORE ACCESS',
    mode: 'cinematic',
    slowMoScale: 0,
    cameraFocus: 'arena',
    beats: [
      {
        id: 'scfc_vex',
        speaker: 'vex',
        speakerName: 'VEX // ENGINEER',
        speakerRole: 'EX-PLANT ENGINEER',
        line: 'Aerial Harvester down and Tunnels back online! The Extraction Portal leads straight into the Main Generator!',
        durationSeconds: 4.1,
        cameraZoom: 0.7,
        slowMoScale: 0,
        cameraFocus: 'arena',
        portraitPath: PORTRAIT_PATHS.vex,
        accent: 'magenta'
      },
      {
        id: 'scfc_kai',
        speaker: 'kai_awakened',
        speakerName: 'KAI // OVERCHARGED',
        speakerRole: 'LOWER CITY FIGHTER',
        line: 'Warden-09 runs out of excuses in this next room. Moving in!',
        durationSeconds: 3.6,
        cameraZoom: 0.72,
        slowMoScale: 0,
        cameraFocus: 'player',
        portraitPath: PORTRAIT_PATHS.kai_awakened,
        accent: 'magenta'
      }
    ]
  };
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
