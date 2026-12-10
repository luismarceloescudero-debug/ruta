import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const aqui = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  base: './',
  publicDir: aqui('../compartido/public'),
  resolve: { alias: { nucleo: aqui('./src/nucleo/index.ts'), '@compartido': aqui('../compartido') } },
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  server: { fs: { allow: [aqui('../..')] } },
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022' },
});
