import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  assetsInclude: ['**/*.glb'],
  server: { host: '127.0.0.1' },
  build: { target: 'es2023', chunkSizeWarningLimit: 4000 },
});
