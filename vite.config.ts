import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// The root Vite project serves the LoadLoop frontend located in ./frontend.
// This lets the Bolt preview display the app while keeping the frontend/
// and backend/ folders as separate, self-contained projects.
export default defineConfig({
  root: 'frontend',
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./frontend/src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
