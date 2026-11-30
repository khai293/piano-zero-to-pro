import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pianozerotopro.app',
  appName: 'Piano Zero-to-Pro',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
