// Arma dist/ (lo que se publica): copia plana, sin transformar nada. Uso: node tools/armar.mjs
// src/* (menos pruebas y harness) + public/* + MapLibre en vendor/ + precarga.json para el service worker.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const aqui = (p) => new URL(`../${p}`, import.meta.url);
rmSync(aqui('dist'), { recursive: true, force: true });
mkdirSync(aqui('dist/vendor'), { recursive: true });
cpSync(aqui('index.html'), aqui('dist/index.html'));
cpSync(aqui('src'), aqui('dist'), { recursive: true, filter: (s) => !/harness\.mjs$/.test(s) });
cpSync(aqui('public'), aqui('dist'), { recursive: true });
for (const f of ['maplibre-gl.mjs', 'maplibre-gl-shared.mjs', 'maplibre-gl-worker.mjs', 'maplibre-gl.css']) {
  cpSync(aqui(`node_modules/maplibre-gl/dist/${f}`), aqui(`dist/vendor/${f}`));
}
execFileSync('node', ['tools/precarga.mjs', 'dist'], { stdio: 'inherit' });
