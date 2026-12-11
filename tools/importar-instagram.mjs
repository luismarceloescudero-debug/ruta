// Convierte la exportacion oficial de Instagram del duenio en pistas para el catalogo (criterio L22 de la fase 3).
// Uso: node tools/importar-instagram.mjs privado/instagram-export [--colecciones "Escapadas,Para viajar"] [--salida privado/catalogo-instagram.json]
// La carpeta de entrada y la salida van en privado/ (ignorado por git): son datos del duenio y de terceros, no se suben al repo publico.
// Sale con codigo 1 si entradas != pistas + repetidas + descartadas, si falta una coleccion pedida o si el catalogo pierde algo.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { leerColecciones, COLECCIONES_VIAJE } from '../src/instagram.js';
import { importar } from '../src/catalogo.js';

const a = process.argv.slice(2);
const opc = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : undefined; };
const carpeta = a.find((x, i) => !x.startsWith('--') && !a[i - 1]?.startsWith('--'));
if (!carpeta) { console.log('Uso: node tools/importar-instagram.mjs <carpeta-del-export> [--colecciones "A,B"] [--salida archivo]'); process.exit(2); }
const archivo = join(carpeta, 'your_instagram_activity', 'saved', 'saved_collections.json');
if (!existsSync(archivo)) { console.log(`FALLA no existe ${archivo}`); process.exit(1); }

const pedidas = opc('--colecciones')?.split(',').map((x) => x.trim()).filter(Boolean) ?? COLECCIONES_VIAJE;
const r = leerColecciones(JSON.parse(readFileSync(archivo, 'utf8')), { colecciones: pedidas });
const imp = importar(r.registros, { fuente: 'Instagram del dueño (exportación oficial, colecciones guardadas)', nivel: 'reel', prefijo: 'ig' });
const cuenta = (f) => { const m = new Map(); for (const l of imp.lugares) m.set(f(l) || '(vacío)', (m.get(f(l) || '(vacío)') ?? 0) + 1); return [...m].sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(' | '); };
const fallas = [];

console.log(`colecciones pedidas: ${pedidas.join(', ')}`);
console.log(`entradas: ${r.entradas} | pistas: ${r.registros.length} | repetidas (mismo reel en otra colección): ${r.repetidas} | descartadas: ${r.descartadas}`);
console.log(`por tipo: ${cuenta((l) => l.tipo)}`);
console.log(`por región: ${cuenta((l) => l.region)}`);
console.log(`con precio entendido: ${imp.lugares.filter((l) => l.precio.estado === 'ok').length} | precio no entendido: ${imp.lugares.filter((l) => l.precio.estado === 'no_entendido').length}`);
console.log(`para revisar (tipo o región sin regla): ${imp.lugares.filter((l) => l.problemas.length).length} de ${imp.lugares.length}`);
for (const av of r.avisos) console.log('AVISO', av);
for (const f of r.faltantes) fallas.push(`la colección pedida «${f}» no está en el export`);
if (r.entradas !== r.registros.length + r.repetidas + r.descartadas) fallas.push('entradas != pistas + repetidas + descartadas');
if (imp.lugares.length !== r.registros.length || imp.descartados) fallas.push('el catalogo perdio pistas');

const salida = opc('--salida');
if (salida && !fallas.length) { writeFileSync(salida, JSON.stringify({ fuente: 'Instagram del dueño (exportación oficial)', nivel: 'reel', lugares: r.registros }, null, 1) + '\n'); console.log(`escrito ${salida}`); }
for (const f of fallas) console.log('FALLA', f);
process.exit(fallas.length ? 1 : 0);
