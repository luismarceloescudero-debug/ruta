import test from 'node:test';
import assert from 'node:assert/strict';
import { nochesEntre } from '../../src/calendario.js';
import { nombreCorto, plural } from '../../src/ui.js';

test('noches entre fechas: fin de mes, de anio y bisiesto', () => {
  assert.equal(nochesEntre('2027-01-09', '2027-01-13'), 4);
  assert.equal(nochesEntre('2027-01-30', '2027-02-02'), 3);
  assert.equal(nochesEntre('2026-12-30', '2027-01-02'), 3);
  assert.equal(nochesEntre('2028-02-28', '2028-03-01'), 2); // 2028 es bisiesto
  assert.equal(nochesEntre('2027-02-28', '2027-03-01'), 1);
  assert.equal(nochesEntre('2027-01-09', '2027-01-09'), 0);
});

test('nombre corto: saca el parentesis, salvo en las regiones, donde sirve mas la ciudad', () => {
  assert.equal(nombreCorto('Mendoza'), 'Mendoza');
  assert.equal(nombreCorto('Buenos Aires (La Plata)'), 'Buenos Aires');
  assert.equal(nombreCorto('Región Metropolitana (Santiago)'), 'Santiago');
  assert.equal(nombreCorto('Tarapacá (Iquique)'), 'Tarapacá');
});

test('plural en espanol con miles', () => {
  assert.equal(plural(1, 'noche', 'noches'), '1 noche');
  assert.equal(plural(2, 'noche', 'noches'), '2 noches');
  assert.equal(plural(1281, 'km', 'km'), '1.281 km');
});
