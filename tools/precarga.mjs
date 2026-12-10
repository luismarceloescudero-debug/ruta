// Lista de archivos que el service worker guarda al instalarse (asi el mapa y el nucleo andan sin red
// desde la PRIMERA visita, no desde la segunda). Uso: node tools/precarga.mjs <carpeta-dist>
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = process.argv[2];
const lista = [];
(function recorrer(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) recorrer(p);
    else lista.push('./' + relative(dist, p).split('\\').join('/'));
  }
})(dist);
const salida = lista.filter((f) => !['./sw.js', './precarga.json', './version.json'].includes(f)).sort();
writeFileSync(join(dist, 'precarga.json'), JSON.stringify(salida));
console.log(`precarga.json: ${salida.length} archivos`);
