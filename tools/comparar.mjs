// Comparador contra el oraculo exacto (P02).
// Uso: node tools/comparar.mjs <carpeta-datos> --harness <archivo.mjs> [--n 10000] [--semilla 1]
// El harness se invoca: node <harness> casos.json resultados.json  y escribe [{id, ok}|{id, error}].
// Falla (codigo 1) si hay UNA diferencia: no existe la categoria "diferencia explicada".
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const dir = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const harness = opt('--harness', 'src/harness.mjs');
const n = Number(opt('--n', '10000'));
const semilla = opt('--semilla', '1');
const brl = args.includes('--brl');
const CONTROL = { 'san-rafael': 251064600, 'villa-traful': 303839100, 'merlo': 204583200 }; // 2.510.646 / 3.038.391 / 2.045.832

const tmp = mkd();
function mkd() { return mkdtempSync(join(tmpdir(), 'ruta-cmp-')); }
const py = (a) => execFileSync('python', ['-X', 'utf8', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

const casos = [];
const gen = join(tmp, 'gen.json');
py(['tools/generar_casos.py', String(n), semilla, gen, ...(brl ? ['--brl'] : [])]);
casos.push(...JSON.parse(readFileSync(gen, 'utf8')));

const cot = { USD: { valor: '1450.5', fecha: '2026-12-10', fuente: 'prueba' }, CLP: { valor: '1.55', fecha: '2026-12-10', fuente: 'prueba' }, ...(brl ? { BRL: { valor: '262.75', fecha: '2026-12-10', fuente: 'prueba' } } : {}) };
const escapadas = JSON.parse(readFileSync(join(dir, 'escapadas.json'), 'utf8'));
for (const e of escapadas) {
  casos.push({ id: `real:${e.id}:total`, fn: 'total', args: [e.filas] });
  casos.push({ id: `real:${e.id}:rango`, fn: 'rango', args: [e.filas] });
  for (const m of brl ? ['USD', 'CLP', 'BRL'] : ['USD', 'CLP']) casos.push({ id: `real:${e.id}:${m}`, fn: 'aMoneda', args: [e.esperado.prob, 'ARS', m, cot] });
}
const f1 = join(tmp, 'casos.json'), fo = join(tmp, 'oraculo.json'), fa = join(tmp, 'actual.json');
writeFileSync(f1, JSON.stringify(casos));
py(['tools/oraculo.py', f1, fo]);
execFileSync('node', [harness, f1, fa], { stdio: ['ignore', 'inherit', 'inherit'] });
const O = new Map(JSON.parse(readFileSync(fo, 'utf8')).map((r) => [r.id, r]));
const A = new Map(JSON.parse(readFileSync(fa, 'utf8')).map((r) => [r.id, r]));

let difs = 0, errores = 0;
const muestra = [];
for (const c of casos) {
  const o = O.get(c.id), a = A.get(c.id);
  const igual = a && JSON.stringify(o) === JSON.stringify(a);
  if (o.error) errores++;
  if (!igual) { difs++; if (muestra.length < 5) muestra.push({ id: c.id, esperado: o, actual: a ?? null }); }
}
let controlOk = true;
for (const e of escapadas) {
  const o = O.get(`real:${e.id}:rango`).ok;
  const t = O.get(`real:${e.id}:total`).ok;
  // Diferencia EXPLICADA (unica): el `esperado` heredado de ruta-2027 guarda min y max redondeados al peso entero
  // (100 centavos); el oraculo nuevo redondea una sola vez al final, en centavos. prob y total son exactos.
  const alPeso = (x) => Math.round(x / 100) * 100;
  const ok = o && o.prob === e.esperado.prob && alPeso(o.min) === e.esperado.min && alPeso(o.max) === e.esperado.max && t === e.esperado.prob && t === CONTROL[e.id];
  if (!ok) { controlOk = false; console.log(`CONTROL ROJO ${e.id}: oraculo ${JSON.stringify(o)} total ${t} esperado ${JSON.stringify(e.esperado)}`); }
  const a = A.get(`real:${e.id}:rango`)?.ok;
  console.log(`control ${e.id}: total ${(t / 100).toLocaleString('es-AR')} | candidato prob ${a ? (a.prob / 100).toLocaleString('es-AR') : 'SIN RESULTADO'}`);
}
console.log(`casos: ${casos.length} (de ellos ${errores} con error esperado) | diferencias sin explicar: ${difs} | cifras de control: ${controlOk ? 'exactas' : 'ROJAS'}`);
for (const m of muestra) console.log('  dif', JSON.stringify(m));
process.exit(difs === 0 && controlOk ? 0 : 1);
