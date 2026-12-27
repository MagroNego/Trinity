import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  assetsInclude: ['**/*.glb', '**/*.som'],
  server: { host: '127.0.0.1' },
  // Os testes de tela desenham por software: numa máquina ocupada, um deles passa dos 5 s de costume sem haver nada errado.
  test: { testTimeout: 20_000 },
  build: { target: 'es2023', chunkSizeWarningLimit: 4000 },
});
