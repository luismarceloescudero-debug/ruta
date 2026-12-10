// P03: datos reales cargan completos. Uso: node tools/datos-reales.mjs privado/datos-reales
// Espera 79 lugares, 1646 estaciones, 4 rutas y 3 escapadas, y 0 filas descartadas sin aviso: cada fila tiene la forma
// esperada. En la CI publica (variable CI) esos datos no existen y la puerta se saltea diciendolo; en la PC del dueño no.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { importar } from '../src/catalogo.js';

const dir = process.argv[2];
if (!existsSync(dir)) {
  if (process.env.CI) { console.log(`SALTEADA en la CI publica: ${dir} no existe (los datos reales no se suben)`); process.exit(0); }
  console.log(`FALLA no existe ${dir}`); process.exit(1);
}
const leer = (n) => JSON.parse(readFileSync(join(dir, n), 'utf8'));
const fallas = [];
const esperar = (nombre, n, esperado) => { console.log(`${nombre}: ${n} (esperado ${esperado})`); if (n !== esperado) fallas.push(`${nombre}: ${n} en vez de ${esperado}`); };

const lugares = leer('d1-lugares.json');
esperar('lugares', lugares.length, 79);
const malosL = lugares.filter((l) => typeof l.tipo !== 'string' || typeof l.region !== 'string' || typeof l.precio !== 'string');
if (malosL.length) fallas.push(`${malosL.length} lugares con forma rara`);
const imp = importar(lugares, { fuente: 'ruta-2027', nivel: 'reel' });
console.log(`importador: ${imp.lugares.length} lugares, ${imp.descartados} descartados, ${imp.lugares.filter((l) => l.problemas.length).length} con problemas`);
if (imp.lugares.length + imp.descartados !== lugares.length || imp.descartados || imp.lugares.some((l) => l.problemas.length)) fallas.push('el importador de lugares perdio o marco datos');

const est = leer('estaciones-patagonia.json');
esperar('estaciones', est.e.length, 1646);
esperar('estaciones segun su meta', est.meta.n, est.e.length);
const malasE = est.e.filter((e) => !(Array.isArray(e) && Number.isFinite(e[0]) && Number.isFinite(e[1]) && typeof e[2] === 'string'));
if (malasE.length) fallas.push(`${malasE.length} estaciones con forma rara`);

const rutas = leer('rutas-osrm.json');
esperar('rutas', rutas.length, 4);
const malasR = rutas.filter((r) => !r.id || !Array.isArray(r.geom) || r.geom.length < 2 || r.geom.some((p) => !(Number.isFinite(p[0]) && Number.isFinite(p[1]))));
if (malasR.length) fallas.push(`${malasR.length} rutas con forma rara`);

const esc = leer('escapadas.json');
esperar('escapadas', esc.length, 3);
const malasF = esc.flatMap((e) => e.filas.filter((f) => !Number.isSafeInteger(f.centavos) || f.centavos < 0 || !f.rubro || !f.origen));
if (malasF.length) fallas.push(`${malasF.length} filas de escapadas con forma rara`);

console.log(`datos-reales: fallas ${fallas.length}`);
for (const f of fallas) console.log('FALLA', f);
process.exit(fallas.length ? 1 : 0);
