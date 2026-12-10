// Importa los lugares de ruta-2027 al formato del catalogo de RUTA, sin perder ninguno (criterio L1 de la fase 3).
// Uso: node tools/importar-lugares.mjs privado/datos-reales/d1-lugares.json [--salida privado/catalogo-real.json] [--esperar 79]
// Sale con codigo 1 si entradas != lugares + descartados, si algun descarte no tiene aviso, o si no coincide --esperar.
// La salida va a privado/ (ignorado por git): son datos del duenio y no se suben al repo publico.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { importar } from '../src/catalogo.js';

const a = process.argv.slice(2);
const opc = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : undefined; };
const entrada = a.find((x, i) => !x.startsWith('--') && !a[i - 1]?.startsWith('--'));
if (!entrada) { console.log('Uso: node tools/importar-lugares.mjs <d1-lugares.json> [--salida archivo] [--esperar N]'); process.exit(2); }

const crudo = JSON.parse(readFileSync(entrada, 'utf8'));
const lista = Array.isArray(crudo) ? crudo : crudo.lugares;
const r = importar(lista, { fuente: 'ruta-2027 (guardado desde reels; el precio es lo que dice el reel)', nivel: 'reel', prefijo: 'r27' });
const cuenta = (f) => r.lugares.filter(f).length;
const fallas = [];

console.log(`entradas: ${r.entradas} | lugares: ${r.lugares.length} | descartados: ${r.descartados} | avisos: ${r.avisos.length}`);
console.log(`con problemas (tipo o region desconocidos): ${cuenta((l) => l.problemas.length)}`);
console.log(`precio: ok ${cuenta((l) => l.precio.estado === 'ok')} | sin precio ${cuenta((l) => l.precio.estado === 'sin_precio')} | no entendido ${cuenta((l) => l.precio.estado === 'no_entendido')}`);
for (const av of r.avisos) console.log(`AVISO posicion ${av.posicion}: ${av.motivo}`);
for (const l of r.lugares.filter((x) => x.precio.estado === 'no_entendido')) console.log(`AVISO ${l.id}: precio no entendido «${l.precio.texto}»`);
if (r.entradas !== r.lugares.length + r.descartados) fallas.push('entradas != lugares + descartados');
if (r.avisos.length !== r.descartados) fallas.push('hay descartes sin aviso');
const esperar = opc('--esperar');
if (esperar !== undefined && r.lugares.length !== Number(esperar)) fallas.push(`se esperaban ${esperar} lugares y salieron ${r.lugares.length}`);

const salida = opc('--salida');
if (salida && !fallas.length) {
  mkdirSync(dirname(salida), { recursive: true });
  writeFileSync(salida, JSON.stringify({ fuente: 'ruta-2027', nivel: 'reel', lugares: lista }, null, 1) + '\n');
  console.log(`escrito ${salida}`);
}
for (const f of fallas) console.log('FALLA', f);
process.exit(fallas.length ? 1 : 0);
