// P20: todo dato se puede cargar a mano y da el mismo total. Uso: node tools/carga-manual.mjs
// En la fase 0 existen estos tipos de dato: combustible (rubro nafta), alojamiento y cotizacion. Estacion y lugar llegan en
// las fases 2 y 3: este script los lista como PENDIENTES (no los da por buenos).
import { total, rango, aMoneda } from '../src/nucleo.js';

const fallas = [];
const fila = (rubro, origen, centavos) => ({ nombre: 'x', rubro, origen, sem: 'amarillo', centavos });
for (const [tipo, rubro, importado] of [['combustible', 'nafta', 'web'], ['alojamiento', 'alojamiento', 'web']]) {
  const a = total([fila(rubro, importado, 123456)]), b = total([fila(rubro, 'manual', 123456)]);
  const ra = rango([fila(rubro, importado, 123456)]), rb = rango([fila(rubro, 'manual', 123456)]);
  const mismo = 'ok' in a && 'ok' in b && a.ok === b.ok && 'ok' in ra && 'ok' in rb && ra.ok.prob === rb.ok.prob;
  console.log(`${tipo}: dato manual ${'ok' in rb ? 'aceptado' : 'RECHAZADO'}, mismo total que importado: ${mismo}`);
  if (!mismo) fallas.push(`${tipo}: el dato manual no da el mismo total`);
}
const cotManual = { USD: { valor: '1500', fecha: '2026-12-10', fuente: 'manual' } };
const cotWeb = { USD: { valor: '1500.0', fecha: '2026-12-10', fuente: 'web' } };
const x = aMoneda(1_500_000, 'ARS', 'USD', cotManual), y = aMoneda(1_500_000, 'ARS', 'USD', cotWeb);
console.log(`cotizacion: manual ${JSON.stringify(x)} | importada ${JSON.stringify(y)}`);
if (!('ok' in x) || JSON.stringify(x) !== JSON.stringify(y)) fallas.push('cotizacion manual distinta de la importada');
console.log('estacion y lugar: PENDIENTES (fases 2 y 3, todavia no existen en la app)');
for (const f of fallas) console.log('FALLA', f);
process.exit(fallas.length ? 1 : 0);
