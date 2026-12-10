// Criterios G1-G8 de docs/specs/fase-1b-feriados.md. Escritas ANTES del codigo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import fc from 'fast-check';
import { pascua, semanaSanta, nocheLarga, aniosSinDato, conjuntoFeriados } from '../../src/feriados.js';
import { estadia } from '../../src/tarifas.js';
import { armar } from '../../src/presupuesto.js';
import { aplanar } from '../../src/geo.js';
import { total } from '../../src/nucleo.js';

const lugares = aplanar(JSON.parse(readFileSync('public/datos/lugares.json', 'utf8')));
const IPC = { mensual: '2.2', fecha: '2026-10-31', fuente: 'prueba' };
const base = { origenId: 'ar-caba', destinoId: 'ar-mendoza', personas: 1, noches: 4, horasManejo: 6, presupuesto: null, ipc: IPC };
const ok = (x) => { const r = armar(x, lugares); assert.ok('ok' in r, JSON.stringify(r)); return r.ok; };
const FER27 = { anios: [2027], fechas: ['2027-01-01', '2027-02-08', '2027-02-09', '2027-03-24', '2027-03-26', '2027-04-02', '2027-05-01', '2027-05-25'] };

test('G1: Pascua a mano', () => {
  assert.equal(pascua(2024), '2024-03-31');
  assert.equal(pascua(2025), '2025-04-20');
  assert.equal(pascua(2026), '2026-04-05');
  assert.equal(pascua(2027), '2027-03-28');
  assert.equal(pascua(2028), '2028-04-16');
  assert.deepEqual(semanaSanta(2027), { jueves: '2027-03-25', viernes: '2027-03-26', pascua: '2027-03-28' });
});

test('G2 (propiedad): la Pascua es domingo entre el 22/3 y el 25/4', () => {
  fc.assert(fc.property(fc.integer({ min: 1900, max: 2200 }), (a) => {
    const p = pascua(a);
    const d = new Date(`${p}T00:00:00Z`);
    return d.getUTCDay() === 0 && p >= `${a}-03-22` && p <= `${a}-04-25`;
  }), { numRuns: 301 });
});

test('G3: regla de noches con fechas reales', () => {
  const s = conjuntoFeriados(FER27.fechas);
  // 2027-05-25 es martes: con puente el lunes 24 no esta en la lista -> no hay fin de semana largo
  assert.equal(nocheLarga('2027-05-22', s), false); // sabado 22: dia 23 domingo, run sab-dom = 2
  // Carnaval lunes 8 y martes 9 de febrero 2027: run sab 6 - mar 9 = 4 dias -> noches de vie 5, sab 6, dom 7, lun 8
  for (const d of ['2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08']) assert.equal(nocheLarga(d, s), true, d);
  assert.equal(nocheLarga('2027-02-04', s), false); // jueves: el dia siguiente es vie 5, laborable
  assert.equal(nocheLarga('2027-02-09', s), false); // noche del martes: el dia siguiente es miercoles
  // 1 de mayo 2027 es sabado: run sab 1 - dom 2 = 2 dias, no es largo
  assert.equal(nocheLarga('2027-04-30', s), false);
  // Viernes Santo 26/3 + Jueves Santo 25/3 + finde, con el 24/3 (miercoles) feriado: run mie 24 - dom 28 = 5 dias
  for (const d of ['2027-03-23', '2027-03-24', '2027-03-25', '2027-03-26', '2027-03-27']) assert.equal(nocheLarga(d, s), true, d);
  assert.equal(nocheLarga('2027-03-28', s), false);
  // Semana Santa sola (sin lista de feriados): jueves a domingo -> noches de miercoles a sabado
  const vacia = conjuntoFeriados([]);
  for (const d of ['2027-03-24', '2027-03-25', '2027-03-26', '2027-03-27']) assert.equal(nocheLarga(d, vacia), true, d);
  assert.equal(nocheLarga('2027-03-23', vacia), false);
  assert.equal(nocheLarga('2027-03-28', vacia), false);
  // Viernes feriado: 2026-12-08 es martes; probemos un viernes inventado en un set propio
  const v = conjuntoFeriados(['2027-07-09']); // viernes
  for (const d of ['2027-07-08', '2027-07-09', '2027-07-10']) assert.equal(nocheLarga(d, v), true, d);
  assert.equal(nocheLarga('2027-07-11', v), false);
});

test('G4: sin feriados y lejos de Semana Santa, igual que la fase 1', () => {
  const sin = ok({ ...base, desde: '2027-05-10' });
  const con = ok({ ...base, desde: '2027-05-10', feriados: { anios: [2027], fechas: [] } });
  assert.deepEqual(con.propuestas.map((p) => p.total), sin.propuestas.map((p) => p.total));
  assert.deepEqual(sin.temporada, { alta: 0, media: 0, baja: 4, permil: 3400 });
  assert.deepEqual(estadia('2027-05-10', 4), sin.temporada); // estadia sin tercer argumento = fase 1
});

test('G5: Semana Santa encarece el alojamiento frente a una semana antes', () => {
  const aloj = (r, i) => r.propuestas[i].filas.find((f) => f.rubro === 'alojamiento').centavos;
  const santa = ok({ ...base, desde: '2027-03-24', noches: 3, feriados: FER27 });
  const antes = ok({ ...base, desde: '2027-03-10', noches: 3, feriados: FER27 });
  for (let i = 0; i < 3; i++) assert.ok(aloj(santa, i) > aloj(antes, i), `nivel ${i}`);
  assert.equal(santa.temporada.alta, 3);
  assert.equal(santa.feriados.nochesLargas, 3);
  assert.deepEqual(santa.feriados.sinDato, []);
});

test('G6: anio sin lista = aviso; lista mal formada = error', () => {
  assert.deepEqual(ok({ ...base, desde: '2027-05-10', feriados: { anios: [2026], fechas: [] } }).feriados.sinDato, [2027]);
  assert.deepEqual(ok({ ...base, desde: '2027-05-10' }).feriados.sinDato, [2027]); // sin lista alguna
  assert.deepEqual(ok({ ...base, desde: '2027-12-30', noches: 4, feriados: { anios: [2027], fechas: [] } }).feriados.sinDato, [2028]); // cruza el anio
  assert.equal(ok(base).feriados, null); // sin fecha no hay nada que decir
  assert.deepEqual(aniosSinDato('2027-12-30', 4, [2027, 2028]), []);
  const malo = (feriados) => assert.deepEqual(armar({ ...base, desde: '2027-05-10', feriados }, lugares), { error: 'feriados_invalidos' }, JSON.stringify(feriados));
  for (const f of [null, 5, 'x', {}, { anios: [2027] }, { anios: '2027', fechas: [] }, { anios: [2027.5], fechas: [] }, { anios: [2027], fechas: ['2027-02-30'] }, { anios: [2027], fechas: [20270101] }, { anios: [2027], fechas: 'x' }]) malo(f);
});

test('G8 (propiedad): el total sigue siendo la suma exacta de las filas con feriados', () => {
  const dia = fc.integer({ min: 0, max: 500 }).map((n) => new Date(Date.UTC(2026, 11, 10 + n)).toISOString().slice(0, 10));
  fc.assert(fc.property(dia, fc.integer({ min: 1, max: 60 }), fc.subarray(FER27.fechas), (desde, noches, fechas) => {
    const r = ok({ ...base, desde, noches, feriados: { anios: [2026, 2027], fechas } });
    const t = r.propuestas.map((p) => p.total);
    return r.propuestas.every((p) => p.total === total(p.filas).ok) && t[0] < t[1] && t[1] < t[2] && r.temporada.alta + r.temporada.media + r.temporada.baja === noches;
  }), { numRuns: 200, seed: 11 });
});

test('G7: feriados.json con forma valida, fuente, fecha de descarga y nivel', () => {
  const j = JSON.parse(readFileSync('public/datos/feriados.json', 'utf8'));
  assert.ok(j.fuente.includes('argentinadatos'));
  assert.match(j.traido, /^20\d\d-\d\d-\d\d$/);
  assert.equal(j.nivel, 'publicado');
  assert.ok(Array.isArray(j.anios) && j.anios.length >= 1 && j.anios.every(Number.isInteger));
  assert.ok(j.feriados.length >= 10);
  for (const f of j.feriados) {
    assert.match(f.fecha, /^20\d\d-\d\d-\d\d$/);
    assert.ok(j.anios.includes(Number(f.fecha.slice(0, 4))), `${f.fecha} fuera de anios`);
    assert.ok(typeof f.nombre === 'string' && f.nombre.length > 2);
  }
  assert.ok(j.feriados.some((f) => f.fecha === '2027-03-26'), 'Viernes Santo 2027');
});
