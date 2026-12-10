// "Despliegue" del candidato 1: copia plana, sin transformar nada. node armar.mjs
import { cpSync, rmSync, mkdirSync } from 'node:fs';

const aqui = (p) => new URL(p, import.meta.url);
rmSync(aqui('./dist'), { recursive: true, force: true });
mkdirSync(aqui('./dist/vendor'), { recursive: true });
for (const f of ['index.html', 'main.js', 'nucleo.js', 'enlaces.js']) cpSync(aqui(`./${f}`), aqui(`./dist/${f}`));
cpSync(aqui('../compartido/public'), aqui('./dist'), { recursive: true });
cpSync(aqui('../compartido/estilos.css'), aqui('./dist/estilos.css'));
for (const f of ['maplibre-gl.mjs', 'maplibre-gl-shared.mjs', 'maplibre-gl-worker.mjs', 'maplibre-gl.css']) cpSync(aqui(`../../node_modules/maplibre-gl/dist/${f}`), aqui(`./dist/vendor/${f}`));
