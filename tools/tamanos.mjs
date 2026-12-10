// P12: modulos chicos y peso inicial. Uso: node tools/tamanos.mjs <src> --lineas 300 --kb 120 [--dist <dist>] [--diferidos maplibre,mapa-]
// - Ningun archivo de la carpeta src pasa de N lineas.
// - Peso inicial = gzip -9 de todo dist/ (html, js, css, wasm, datos) salvo los archivos cuyo nombre contiene un texto de
//   --diferidos (mapa y su estilo: carga diferida) y salvo sw.js/precarga.json/manifest/icono. Tiene que ser <= KB.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const [src, maxLineas, maxKb] = [a[0], Number(opt('--lineas', '300')), Number(opt('--kb', '120'))];
const dist = opt('--dist', null);
const diferidos = opt('--diferidos', 'maplibre,mapa-').split(',');
const fallas = [];
const lista = (d, f) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? lista(p, f) : f(p) ? [p] : []; });

let mayor = ['', 0];
for (const p of lista(src, (p) => /\.(ts|tsx|js|mjs|css)$/.test(p))) {
  const l = readFileSync(p, 'utf8').split('\n').length;
  if (l > mayor[1]) mayor = [p, l];
  if (l > maxLineas) fallas.push(`${p}: ${l} lineas (tope ${maxLineas})`);
}
console.log(`archivo mas largo de ${src}: ${mayor[0]} con ${mayor[1]} lineas (tope ${maxLineas})`);
if (dist) {
  let bytes = 0;
  for (const p of lista(dist, (p) => !/(sw\.js|precarga\.json|\.webmanifest|icon\.svg)$/.test(p))) {
    if (diferidos.some((d) => p.includes(d))) continue;
    bytes += gzipSync(readFileSync(p), { level: 9 }).length;
  }
  const kb = bytes / 1024;
  console.log(`peso inicial gzip -9 de ${dist} (sin diferidos ${diferidos.join(', ')}): ${kb.toFixed(1)} KB (tope ${maxKb})`);
  if (kb > maxKb) fallas.push(`peso inicial ${kb.toFixed(1)} KB > ${maxKb} KB`);
}
for (const f of fallas) console.log('FALLA', f);
process.exit(fallas.length ? 1 : 0);
