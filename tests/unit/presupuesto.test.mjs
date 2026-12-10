// Criterios C1-C6 de docs/specs/app-completa.md. Las pruebas se escribieron ANTES del motor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { armar } from '../../src/presupuesto.js';
import { aplanar, distanciaKm } from '../../src/geo.js';
import { total, rango } from '../../src/nucleo.js';

const lugares = aplanar(JSON.parse(readFileSync('public/datos/lugares.json', 'utf8')));
const base = { origenId: 'ar-caba', destinoId: 'ar-mendoza', personas: 2, noches: 4, horasManejo: 6, presupuesto: null };
const ok = (x) => { const r = armar(x, lugares); assert.ok('ok' in r, JSON.stringify(r)); return r.ok; };

function azar(semilla) { let a = semilla; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function entradaAlAzar(r) {
  const ids = lugares.map((l) => l.id);
  const o = ids[Math.floor(r() * ids.length)];
  let d = ids[Math.floor(r() * ids.length)];
  if (d === o) d = ids[(ids.indexOf(o) + 1) % ids.length];
  return { origenId: o, destinoId: d, personas: 1 + Math.floor(r() * 20), noches: 1 + Math.floor(r() * 60), horasManejo: 1 + Math.floor(r() * 12), presupuesto: null };
}

test('geo: Buenos Aires a Mendoza queda cerca de los 980 km en linea recta', () => {
  const a = lugares.find((l) => l.id === 'ar-caba'), b = lugares.find((l) => l.id === 'ar-mendoza');
  const km = distanciaKm(a, b);
  assert.ok(km > 900 && km < 1060, `km ${km}`);
  assert.equal(distanciaKm(a, a), 0);
});

test('C1: Economico < Medio < Confort en 200 entradas validas', () => {
  const r = azar(7);
  for (let i = 0; i < 200; i++) {
    const x = ok(entradaAlAzar(r));
    const t = x.propuestas.map((p) => p.total);
    assert.deepEqual(x.propuestas.map((p) => p.id), ['economico', 'medio', 'confort']);
    assert.ok(t[0] < t[1] && t[1] < t[2], `totales ${t}`);
  }
});

test('C2 y C3: el total es la suma exacta de las filas y el nucleo acepta todas las filas', () => {
  const r = azar(11);
  for (let i = 0; i < 200; i++) {
    for (const p of ok(entradaAlAzar(r)).propuestas) {
      assert.equal(p.total, total(p.filas).ok);
      assert.ok(Number.isSafeInteger(p.total) && p.total > 0);
      const rg = rango(p.filas);
      assert.ok('ok' in rg, JSON.stringify(rg));
      assert.deepEqual(p.rango, rg.ok);
      assert.ok(p.rango.min < p.rango.prob && p.rango.prob < p.rango.max);
    }
  }
});

test('C4: mas horas de manejo por dia nunca aumenta las noches de paso', () => {
  const r = azar(3);
  for (let i = 0; i < 100; i++) {
    const e = entradaAlAzar(r);
    let anterior = Infinity;
    for (let h = 1; h <= 12; h++) {
      const n = ok({ ...e, horasManejo: h }).nochesPaso;
      assert.ok(n <= anterior, `${e.origenId}->${e.destinoId} h=${h}: ${n} > ${anterior}`);
      anterior = n;
    }
  }
});

test('noches de paso: regla escrita a mano (80 km/h, tramos = ceil(horas / horas por dia), noches = tramos - 1, ida y vuelta)', () => {
  const km = ok(base).km;
  assert.ok(km > 1200 && km < 1350, `km ${km}`); // ~986 km en linea recta * 1,3
  for (const h of [3, 4, 6, 8, 10, 12]) {
    const horasIda = Math.ceil(km / 80);
    assert.equal(ok({ ...base, horasManejo: h }).nochesPaso, 2 * (Math.ceil(horasIda / h) - 1), `h=${h}`);
  }
  assert.equal(ok({ ...base, horasManejo: 12 }).nochesPaso, 2); // 16-17 h en 2 tramos de hasta 12 h: 1 noche por sentido
  const corto = ok({ origenId: 'ar-cordoba', destinoId: 'ar-sanluis', personas: 2, noches: 3, horasManejo: 10, presupuesto: null });
  assert.equal(corto.nochesPaso, 0);
  assert.ok(!corto.propuestas[0].filas.some((f) => f.rubro === 'noches de paso'));
});

test('C5: entradas malas dan error con codigo, nunca un numero', () => {
  const malo = (cambio, codigo) => assert.deepEqual(armar({ ...base, ...cambio }, lugares), { error: codigo });
  malo({ destinoId: 'ar-caba' }, 'mismo_lugar');
  malo({ origenId: 'xx-nada' }, 'lugar_desconocido');
  malo({ destinoId: 'xx-nada' }, 'lugar_desconocido');
  for (const p of [0, 21, 1.5, -1, NaN, '2']) malo({ personas: p }, 'personas_invalidas');
  for (const n of [0, 61, 2.5, -3, NaN]) malo({ noches: n }, 'noches_invalidas');
  for (const h of [0, 13, 4.5, NaN]) malo({ horasManejo: h }, 'horas_invalidas');
  for (const p of [-1, 1.5, NaN, '100']) malo({ presupuesto: p }, 'presupuesto_invalido');
});

test('C6: hay cruce de frontera si y solo si cambia el pais', () => {
  const r = azar(5);
  for (let i = 0; i < 200; i++) {
    const e = entradaAlAzar(r);
    const pais = (id) => id.split('-')[0];
    const cruza = pais(e.origenId) !== pais(e.destinoId);
    for (const p of ok(e).propuestas) assert.equal(p.filas.some((f) => f.rubro === 'cruce de frontera'), cruza, `${e.origenId}->${e.destinoId}`);
  }
});

test('presupuesto del usuario: marca si entra y cuanto sobra o falta, sobre el valor probable', () => {
  const sin = ok(base).propuestas;
  const x = ok({ ...base, presupuesto: sin[1].total });
  assert.equal(x.propuestas[0].entra, true);
  assert.equal(x.propuestas[1].entra, true);
  assert.equal(x.propuestas[1].diferencia, 0);
  assert.equal(x.propuestas[2].entra, false);
  assert.equal(x.propuestas[2].diferencia, sin[1].total - sin[2].total);
  assert.equal(ok(base).propuestas[0].entra, null);
});

test('cada propuesta declara su origen: todo supuesto mientras no haya datos reales', () => {
  for (const p of ok(base).propuestas) for (const f of p.filas) assert.equal(f.origen, 'supuesto', f.nombre);
});
