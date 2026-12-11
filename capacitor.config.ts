import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fechalista.poc',
  appName: 'FechaLista',
  webDir: 'dist',
  backgroundColor: '#0d2340',
  server: {
    androidScheme: 'https',
  },
};

export default config;
