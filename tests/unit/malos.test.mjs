// P04: un dato malo es un ERROR con codigo; jamas se vuelve 0 ni pesos (E05).
import test from 'node:test';
import assert from 'node:assert/strict';
import { total, rango, aMoneda } from '../../src/nucleo.js';

const fila = (o = {}) => ({ nombre: 'x', rubro: 'comida', origen: 'supuesto', sem: 'amarillo', centavos: 1000, ...o });
const cot = { USD: { valor: '1450.5', fecha: '2026-12-10', fuente: 't' }, CLP: { valor: '1.55', fecha: '2026-12-10', fuente: 't' } };

test('moneda desconocida = error, no pesos', () => {
  assert.deepEqual(aMoneda(1000, 'ARS', 'EUR', cot), { error: 'moneda_desconocida' });
  assert.deepEqual(aMoneda(1000, 'eur', 'ARS', cot), { error: 'moneda_desconocida' });
  assert.deepEqual(aMoneda(1000, 'ARS', '', cot), { error: 'moneda_desconocida' });
});
test('cotizacion faltante o invalida = error', () => {
  assert.deepEqual(aMoneda(1000, 'ARS', 'USD', {}), { error: 'cotizacion_faltante' });
  assert.deepEqual(aMoneda(1000, 'ARS', 'USD', { USD: { valor: '0', fecha: 'x', fuente: 'x' } }), { error: 'cotizacion_invalida' });
  assert.deepEqual(aMoneda(1000, 'ARS', 'USD', { USD: { valor: '1,5', fecha: 'x', fuente: 'x' } }), { error: 'cotizacion_invalida' });
});
test('centavos negativos, con coma o no numericos = error', () => {
  for (const c of [-1, 0.5, NaN, Infinity, '100', null, undefined, 2 ** 60]) {
    assert.deepEqual(total([fila({ centavos: c })]), { error: 'centavos_invalidos' }, String(c));
    assert.deepEqual(rango([fila({ centavos: c })]), { error: 'centavos_invalidos' }, String(c));
    assert.deepEqual(aMoneda(/** @type {any} */ (c), 'ARS', 'USD', cot), { error: 'centavos_invalidos' }, String(c));
  }
});
test('rubro u origen desconocido = error (tambien nombres del prototipo de Object)', () => {
  for (const [rubro, origen] of [['hotel', 'supuesto'], ['comida', 'rumor'], ['constructor', 'name'], ['__proto__', 'x'], ['', '']]) {
    assert.deepEqual(rango([fila({ rubro, origen })]), { error: 'rubro_origen_desconocido' }, `${rubro}/${origen}`);
  }
});
