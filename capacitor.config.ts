import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.neonsurvivor.game',
  appName: 'Neon Survivor',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
