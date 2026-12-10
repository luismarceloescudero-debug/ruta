// Invariantes del nucleo con fast-check (ficha F1) y casos fijos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { total, rango, aMoneda, MONEDAS } from '../../src/nucleo.js';

const RUBROS = { nafta: ['supuesto', 'oficial', 'web', 'manual'], comida: ['supuesto', 'manual'], alojamiento: ['cotizacion', 'web', 'guardado', 'ia', 'supuesto', 'manual'], peajes: ['manual'] };
const filaArb = fc.constantFrom(...Object.entries(RUBROS).flatMap(([rubro, os]) => os.map((origen) => ({ rubro, origen }))))
  .chain((ro) => fc.record({ centavos: fc.integer({ min: 0, max: 10 ** 9 }), sem: fc.constantFrom('verde', 'amarillo', 'rojo') }).map((x) => ({ nombre: 'x', ...ro, ...x })));
const cot = { USD: { valor: '1450.5', fecha: 'f', fuente: 't' }, CLP: { valor: '1.55', fecha: 'f', fuente: 't' } };

test('total = suma de las filas y coincide con prob', () => {
  fc.assert(fc.property(fc.array(filaArb, { maxLength: 20 }), (filas) => {
    const t = total(filas), r = rango(filas);
    assert.ok('ok' in t && 'ok' in r);
    assert.equal(t.ok, filas.reduce((s, f) => s + f.centavos, 0));
    assert.equal(r.ok.prob, t.ok);
    assert.ok(r.ok.min <= r.ok.prob && r.ok.prob <= r.ok.max);
  }));
});
test('metamorfica: sumar d centavos a una fila suma exactamente d al total', () => {
  fc.assert(fc.property(fc.array(filaArb, { minLength: 1, maxLength: 10 }), fc.integer({ min: 0, max: 10 ** 6 }), (filas, d) => {
    const antes = total(filas), mod = filas.map((f, i) => (i === 0 ? { ...f, centavos: f.centavos + d } : f));
    assert.equal(/** @type {any} */ (total(mod)).ok, /** @type {any} */ (antes).ok + d);
  }));
});
test('ARS a ARS no cambia nada y ida y vuelta no se aleja mas de 1 centavo por unidad de cotizacion', () => {
  fc.assert(fc.property(fc.integer({ min: 0, max: 10 ** 10 }), (c) => {
    assert.equal(/** @type {any} */ (aMoneda(c, 'ARS', 'ARS', cot)).ok, c);
    const usd = /** @type {any} */ (aMoneda(c, 'ARS', 'USD', cot)).ok;
    const vuelta = /** @type {any} */ (aMoneda(usd, 'USD', 'ARS', cot)).ok;
    assert.ok(Math.abs(vuelta - c) <= 1451, `${c} -> ${usd} -> ${vuelta}`);
  }));
});
test('MONEDAS: toda moneda declarada convierte (o pide su cotizacion), ninguna se ignora', () => {
  for (const m of MONEDAS) {
    const r = aMoneda(100000, 'ARS', m, cot);
    assert.ok('ok' in r, m);
  }
});
test('USD 1450,5: 1.000.000 centavos (10.000 pesos) son US$ 6,89', () => {
  assert.deepEqual(aMoneda(1_000_000, 'ARS', 'USD', cot), { ok: 689 });
});
