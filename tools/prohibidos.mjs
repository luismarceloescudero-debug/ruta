// P04 (parte 2): patrones que esconden datos malos. Uso: node tools/prohibidos.mjs <carpeta-src>
// Prohibido en el codigo de la app: `|| 0`, `+v||0`, `catch {}` vacio (tambien con solo un comentario) y `.catch(() => {})` vacio.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PATRONES = [
  [/\|\|\s*0(?![.\d])/, 'valor por defecto `|| 0` (un dato malo se vuelve 0)'],
  [/\+\s*\w+\s*\|\|\s*0/, '`+v || 0`'],
  [/catch\s*(\([^)]*\))?\s*\{\s*(\/\*[\s\S]*?\*\/|\/\/[^\n]*)?\s*\}/, '`catch {}` vacio (falla en silencio)'],
  [/\.catch\(\s*\(\s*\w*\s*\)\s*=>\s*(\{\s*(\/\*[\s\S]*?\*\/|\/\/[^\n]*)?\s*\}|undefined|null)\s*\)/, '`.catch(() => {})` vacio (falla en silencio)'],
];
const fallas = [];
let archivos = 0;
(function recorrer(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) { if (n !== 'node_modules') recorrer(p); continue; }
    if (!/\.(ts|tsx|js|mjs)$/.test(n)) continue;
    archivos++;
    const t = readFileSync(p, 'utf8');
    for (const [re, que] of PATRONES) {
      const m = re.exec(t);
      if (m) fallas.push(`${p}:${t.slice(0, m.index).split('\n').length}: ${que}`);
    }
  }
})(process.argv[2]);
console.log(`prohibidos: ${archivos} archivos revisados | fallas: ${fallas.length}`);
for (const f of fallas) console.log('FALLA', f);
process.exit(fallas.length ? 1 : 0);
