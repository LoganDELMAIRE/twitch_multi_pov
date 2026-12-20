import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Migré depuis Create React App : on garde le préfixe REACT_APP_ des variables
// d'environnement et le dossier de sortie build/ (utilisé par le Dockerfile).
export default defineConfig({
  plugins: [react()],
  envPrefix: 'REACT_APP_',
  build: {
    outDir: 'build',
    sourcemap: false,
  },
  server: {
    port: 3000,
  },
});
