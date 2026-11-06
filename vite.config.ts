import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Aucune clé secrète n'est injectée dans le code du navigateur : l'IA est appelée par le serveur.
export default defineConfig({
  server: {
    port: 3010,
    host: '127.0.0.1',
    // En développement, les appels /api sont transmis au serveur Express
    proxy: {
      '/api': 'http://127.0.0.1:4100',
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
