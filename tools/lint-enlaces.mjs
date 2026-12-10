// P06 (parte 2): todo enlace externo pasa por safeUrl. Uso: node tools/lint-enlaces.mjs <carpeta-src>
// Reglas: ningun `href="http..."` literal; nada de window.open, location.href = ni innerHTML; y cada `href={x}` usa un
// identificador cuyo valor sale de safeUrl(...) o urlBooking(...) (que a su vez llama a safeUrl) en el mismo archivo.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const fallas = [];
let hrefs = 0;
(function recorrer(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) { recorrer(p); continue; }
    if (!/\.(ts|tsx|js|mjs|html)$/.test(n)) continue;
    const t = readFileSync(p, 'utf8');
    const linea = (i) => t.slice(0, i).split('\n').length;
    for (const m of t.matchAll(/href\s*=\s*["']https?:/g)) fallas.push(`${p}:${linea(m.index)}: href literal a un sitio externo`);
    for (const m of t.matchAll(/window\.open\(|location\.href\s*=|\.innerHTML\s*=|dangerouslySetInnerHTML/g)) fallas.push(`${p}:${linea(m.index)}: ${m[0]} (usar safeUrl y esc)`);
    for (const m of t.matchAll(/href\s*[=:]\s*\{?\s*([A-Za-z_$][\w$]*)\s*\}?/g)) {
      const id = m[1];
      if (/^(href|true|false)$/.test(id)) continue;
      hrefs++;
      if (!new RegExp(`(const|let)\\s+${id}\\s*=\\s*(safeUrl|urlBooking)\\(`).test(t)) fallas.push(`${p}:${linea(m.index)}: href={${id}} no sale de safeUrl/urlBooking`);
    }
  }
})(process.argv[2]);
console.log(`lint-enlaces: ${hrefs} href revisados | fallas: ${fallas.length}`);
for (const f of fallas) console.log('FALLA', f);
process.exit(fallas.length ? 1 : 0);
