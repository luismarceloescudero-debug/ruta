// Criterios F2-F11 de docs/specs/fase-1-presupuesto.md. Las pruebas se escribieron ANTES del codigo nuevo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import fc from 'fast-check';
import { armar } from '../../src/presupuesto.js';
import { aplanar } from '../../src/geo.js';
import { total, rango, aMoneda } from '../../src/nucleo.js';
import { VEHICULOS, FECHA_TARIFAS, temporadaDe, estadia, mesesHasta } from '../../src/tarifas.js';
import { ajusteInflacion } from '../../src/inflacion.js';
import { probEntra } from '../../src/riesgo.js';
import { estadoCotizacion } from '../../src/cotizacion.js';

const lugares = aplanar(JSON.parse(readFileSync('public/datos/lugares.json', 'utf8')));
const IPC = { mensual: '2.2', fecha: '2026-10-31', fuente: 'prueba' };
const base = { origenId: 'ar-caba', destinoId: 'ar-mendoza', personas: 2, noches: 4, horasManejo: 6, presupuesto: null };
const ok = (x) => { const r = armar(x, lugares); assert.ok('ok' in r, JSON.stringify(r)); return r.ok; };
const fila = (p, rubro) => p.filas.find((f) => f.rubro === rubro);
const ids = lugares.map((l) => l.id);

test('F2: sin vehiculo ni fecha da exactamente los importes de la fase 0 (valores escritos a mano)', () => {
  const a = ok(base);
  assert.deepEqual([a.km, a.horasIda, a.nochesPaso], [1281, 17, 4]);
  assert.deepEqual(a.propuestas.map((p) => [p.total, p.rango.min, p.rango.max]),
    [[94145000, 67875500, 120414500], [151145000, 106555500, 195734500], [269675000, 187649500, 351700500]]);
  const b = ok({ origenId: 'ar-cordoba', destinoId: 'cl-santiago', personas: 5, noches: 7, horasManejo: 8, presupuesto: null });
  assert.deepEqual(b.propuestas.map((p) => [p.total, p.rango.min, p.rango.max]),
    [[211800000, 145458000, 278142000], [399500000, 271378000, 527622000], [771060000, 520676000, 1021444000]]);
  assert.equal(a.vehiculo.id, 'mediano');
  assert.equal(a.temporada, null);
  assert.equal(a.inflacion, null);
});

test('F3 y F4: litros por vehiculo, a mano; el diesel usa gasoil', () => {
  const lit = (v) => Math.ceil((2 * 1281 * v.dl100) / 1000);
  assert.deepEqual(VEHICULOS.map((v) => v.id), ['chico', 'mediano', 'suv', 'camioneta', 'diesel']);
  assert.equal(VEHICULOS.find((v) => v.id === 'mediano').dl100, 90);
  for (const v of VEHICULOS) {
    const r = ok({ ...base, vehiculoId: v.id });
    assert.equal(r.litros, lit(v), v.id);
    const f = r.propuestas[0].filas[0];
    assert.equal(f.rubro, v.combustible === 'gasoil' ? 'gasoil' : 'nafta', v.id);
    assert.ok(f.nombre.includes('1281') === false && f.nombre.includes('2562'), f.nombre);
  }
  assert.equal(ok({ ...base, vehiculoId: 'chico' }).litros, Math.ceil((2 * 1281 * 65) / 1000));
});

test('F3 (propiedad): mas consumo nunca da menos combustible, misma entrada', () => {
  const orden = VEHICULOS.filter((v) => v.combustible === 'nafta').sort((a, b) => a.dl100 - b.dl100);
  fc.assert(fc.property(fc.constantFrom(...ids), fc.constantFrom(...ids), (o, d) => {
    fc.pre(o !== d);
    const e = { ...base, origenId: o, destinoId: d };
    const l = orden.map((v) => ok({ ...e, vehiculoId: v.id }).litros);
    return l.every((x, i) => i === 0 || x >= l[i - 1]);
  }), { numRuns: 150, seed: 42 });
});

test('F5: temporada noche por noche con fechas reales', () => {
  assert.equal(temporadaDe('2027-01-15'), 'alta');
  assert.equal(temporadaDe('2026-12-14'), 'media');
  assert.equal(temporadaDe('2026-12-15'), 'alta');
  assert.equal(temporadaDe('2027-02-28'), 'alta');
  assert.equal(temporadaDe('2027-03-01'), 'media');
  assert.equal(temporadaDe('2028-02-29'), 'alta'); // bisiesto
  assert.equal(temporadaDe('2027-05-01'), 'baja');
  assert.equal(temporadaDe('2027-06-30'), 'baja');
  assert.equal(temporadaDe('2027-07-12'), 'media');
  assert.equal(temporadaDe('2027-07-13'), 'alta');
  assert.equal(temporadaDe('2027-08-01'), 'media');
  assert.equal(temporadaDe('2027-09-01'), 'baja');
  assert.equal(temporadaDe('2027-11-15'), 'baja');
  assert.equal(temporadaDe('2027-11-16'), 'media');
  // 3 noches que cruzan el fin de ano: 30/12, 31/12, 1/1 = todas alta
  assert.deepEqual(estadia('2026-12-30', 3), { alta: 3, media: 0, baja: 0, permil: 3900 });
  // 3 noches que cruzan el 14 al 15 de diciembre: 13 media, 14 media, 15 alta
  assert.deepEqual(estadia('2026-12-13', 3), { alta: 1, media: 2, baja: 0, permil: 1300 + 2000 });
  assert.deepEqual(estadia('2027-05-10', 2), { alta: 0, media: 0, baja: 2, permil: 1700 });
});

test('F5: alta > media > baja en el alojamiento; el resto de las filas no cambia', () => {
  const alta = ok({ ...base, desde: '2027-01-10', ipc: IPC });
  const media = ok({ ...base, desde: '2027-03-20', ipc: IPC });
  const baja = ok({ ...base, desde: '2027-05-10', ipc: IPC });
  for (let i = 0; i < 3; i++) {
    const [a, m, b] = [alta, media, baja].map((r) => fila(r.propuestas[i], 'alojamiento').centavos);
    assert.ok(a > m && m > b, `${i}: ${a} ${m} ${b}`);
    assert.equal(fila(alta.propuestas[i], 'comida').centavos, fila(media.propuestas[i], 'comida').centavos);
  }
  // a mano: 4 noches, 1 hab., hotel economico 3.500.000 centavos, todas en alta (x1,30) = 4 x 3.500.000 x 1,3
  const solo = ok({ origenId: 'ar-caba', destinoId: 'ar-mendoza', personas: 1, noches: 4, horasManejo: 6, presupuesto: null, desde: '2027-01-10', ipc: IPC });
  assert.equal(fila(solo.propuestas[0], 'alojamiento').centavos, 18_200_000);
  assert.deepEqual(alta.temporada, { alta: 4, media: 0, baja: 0, permil: 5200 });
});

test('F6: inflacion en bigint exacto, a mano', () => {
  // 100.000.000 centavos, 2,2 % mensual: 1 mes = 2.200.000; 2 meses = 100.000.000 x (1,022^2 - 1) = 4.448.400
  assert.deepEqual(ajusteInflacion(100_000_000, 1, '2.2'), { ok: 2_200_000 });
  assert.deepEqual(ajusteInflacion(100_000_000, 2, '2.2'), { ok: 4_448_400 });
  assert.deepEqual(ajusteInflacion(100_000_000, 0, '2.2'), { ok: 0 });
  assert.deepEqual(ajusteInflacion(100_000_000, 12, '0'), { ok: 0 });
  assert.deepEqual(ajusteInflacion(1, 1, '2.2'), { ok: 0 }); // .022 centavos redondea a 0
  assert.deepEqual(ajusteInflacion(25, 1, '2.2'), { ok: 1 }); // .55 sube a 1 (half-up)
});

test('F6: meses hasta la salida y fila de inflacion en el motor', () => {
  assert.equal(FECHA_TARIFAS, '2026-12-10');
  assert.equal(mesesHasta('2026-12-31'), 0);
  assert.equal(mesesHasta('2027-01-01'), 1);
  assert.equal(mesesHasta('2027-12-05'), 12);
  assert.equal(mesesHasta('2026-01-01'), 0); // fecha pasada: no se achica
  const sin = ok({ ...base, desde: '2026-12-20', ipc: IPC });
  for (const p of sin.propuestas) assert.equal(fila(p, 'inflacion'), undefined);
  assert.equal(sin.inflacion, null);
  const con = ok({ ...base, desde: '2027-03-05', ipc: IPC });
  assert.deepEqual(con.inflacion, { meses: 3, mensual: '2.2' });
  for (const p of con.propuestas) {
    const f = fila(p, 'inflacion');
    const resto = p.filas.filter((x) => x.rubro !== 'inflacion');
    assert.equal(f.centavos, ajusteInflacion(total(resto).ok, 3, '2.2').ok);
    assert.equal(f.origen, 'supuesto');
    assert.equal(p.total, total(p.filas).ok);
  }
  // el rango se ensancha con la distancia: mas meses, mas ancho en proporcion
  const lejos = ok({ ...base, desde: '2027-12-05', ipc: IPC });
  const ancho = (r) => (r.propuestas[1].rango.max - r.propuestas[1].rango.min) / r.propuestas[1].total;
  assert.ok(ancho(lejos) > ancho(con) && ancho(con) > ancho(sin));
});

test('F7: errores con codigo, nunca un numero', () => {
  const malo = (cambio, codigo) => assert.deepEqual(armar({ ...base, ...cambio }, lugares), { error: codigo }, JSON.stringify(cambio));
  malo({ vehiculoId: 'tanque' }, 'vehiculo_desconocido');
  malo({ vehiculoId: null }, 'vehiculo_desconocido');
  malo({ vehiculoId: '' }, 'vehiculo_desconocido');
  for (const d of ['2027-02-30', '2027-13-01', '27-01-01', '2027/01/10', 'manana', '', 20270110, null]) malo({ desde: d, ipc: IPC }, 'fecha_invalida');
  malo({ desde: '2029-12-10', ipc: IPC }, 'fecha_fuera_de_rango'); // mas de 24 meses
  malo({ desde: '2027-03-05' }, 'ipc_faltante');
  for (const m of ['', 'x', '-1', '2,2', '51', '1e3', null, 2.2]) malo({ desde: '2027-03-05', ipc: { ...IPC, mensual: m } }, 'ipc_invalido');
  assert.deepEqual(ajusteInflacion(100, 1, '99999'), { error: 'ipc_invalido' });
  assert.deepEqual(ajusteInflacion(-5, 1, '2.2'), { error: 'centavos_invalidos' });
  assert.deepEqual(ajusteInflacion(1.5, 1, '2.2'), { error: 'centavos_invalidos' });
});

test('F7: el IPC no se pide si no hace falta (0 meses o sin fecha)', () => {
  assert.ok(ok({ ...base, desde: '2026-12-20' }).propuestas.length === 3);
  assert.ok(ok({ ...base }).propuestas.length === 3);
});

test('F8 (propiedad): el total es la suma exacta y el nucleo acepta todas las filas, con vehiculo, fecha e IPC', () => {
  const dia = fc.integer({ min: 0, max: 700 }).map((n) => new Date(Date.UTC(2026, 11, 10 + n)).toISOString().slice(0, 10));
  fc.assert(fc.property(
    fc.constantFrom(...ids), fc.constantFrom(...ids), fc.integer({ min: 1, max: 20 }), fc.integer({ min: 1, max: 60 }), fc.integer({ min: 1, max: 12 }),
    fc.constantFrom(...VEHICULOS.map((v) => v.id)), dia, fc.integer({ min: 0, max: 200 }),
    (o, d, personas, noches, horasManejo, vehiculoId, desde, mil) => {
      fc.pre(o !== d);
      const r = ok({ origenId: o, destinoId: d, personas, noches, horasManejo, presupuesto: null, vehiculoId, desde, ipc: { ...IPC, mensual: (mil / 10).toString() } });
      const t = r.propuestas.map((p) => p.total);
      return r.propuestas.every((p) => p.total === total(p.filas).ok && 'ok' in rango(p.filas) && p.rango.min < p.rango.prob && p.rango.prob < p.rango.max) && t[0] < t[1] && t[1] < t[2];
    }), { numRuns: 300, seed: 7 });
});

test('F9: probabilidad de entrar, a mano y por propiedades', () => {
  const r = { min: 100, prob: 150, max: 250 }; // triangular a=100 c=150 b=250
  assert.deepEqual(probEntra(r, 100), { ok: 0 });
  assert.deepEqual(probEntra(r, 50), { ok: 0 });
  assert.deepEqual(probEntra(r, 250), { ok: 100 });
  assert.deepEqual(probEntra(r, 999), { ok: 100 });
  assert.deepEqual(probEntra(r, 150), { ok: 33 }); // (c-a)/(b-a) = 50/150 = 33,3
  assert.deepEqual(probEntra(r, 125), { ok: 8 }); // 25^2 / (150 x 50) = 8,3
  assert.deepEqual(probEntra(r, 200), { ok: 83 }); // 1 - 50^2 / (150 x 100) = 83,3
  assert.deepEqual(probEntra({ min: 100, prob: 100, max: 250 }, 100), { error: 'rango_invalido' });
  assert.deepEqual(probEntra(r, -1), { error: 'centavos_invalidos' });
  assert.deepEqual(probEntra(r, 1.5), { error: 'centavos_invalidos' });
  fc.assert(fc.property(fc.integer({ min: 1, max: 1e9 }), fc.integer({ min: 1, max: 1e9 }), fc.integer({ min: 1, max: 1e9 }), fc.integer({ min: 0, max: 4e9 }), fc.integer({ min: 0, max: 4e9 }), (a, b, c, x, y) => {
    const [mn, pr, mx] = [a, a + b, a + b + c];
    const [p, q] = [probEntra({ min: mn, prob: pr, max: mx }, Math.min(x, y)).ok, probEntra({ min: mn, prob: pr, max: mx }, Math.max(x, y)).ok];
    return Number.isInteger(p) && p >= 0 && q <= 100 && p <= q && probEntra({ min: mn, prob: pr, max: mx }, mn).ok === 0 && probEntra({ min: mn, prob: pr, max: mx }, mx).ok === 100;
  }), { numRuns: 500, seed: 3 });
});

test('F9: cada propuesta con presupuesto trae su probabilidad; sin presupuesto, null', () => {
  const sin = ok(base).propuestas;
  assert.ok(sin.every((p) => p.probEntra === null));
  const con = ok({ ...base, presupuesto: sin[1].total }).propuestas;
  assert.ok(con.every((p) => Number.isInteger(p.probEntra) && p.probEntra >= 0 && p.probEntra <= 100));
  assert.ok(con[0].probEntra > con[1].probEntra && con[1].probEntra > con[2].probEntra);
  assert.deepEqual(con.map((p) => p.probEntra), con.map((p) => probEntra(p.rango, sin[1].total).ok));
});

test('F10: moneda desconocida = error, nunca pesos', () => {
  const cot = { USD: { valor: '1625', fecha: '2026-12-10', fuente: 'prueba' }, CLP: { valor: '1.588', fecha: '2026-12-10', fuente: 'prueba' } };
  for (const m of ['EUR', 'BRL', 'eur', 'usd', '', ' ARS', 'ARS ', 'XXX']) {
    assert.deepEqual(aMoneda(1000, 'ARS', m, cot), { error: 'moneda_desconocida' }, JSON.stringify(m));
    assert.deepEqual(aMoneda(1000, m, 'ARS', cot), { error: 'moneda_desconocida' }, JSON.stringify(m));
  }
  assert.ok('ok' in aMoneda(1000, 'ARS', 'USD', cot));
});

test('F11: cotizacion vieja = aviso (nunca se oculta)', () => {
  const c = (fecha) => ({ valor: '1625', fecha, fuente: 'BCRA' });
  assert.equal(estadoCotizacion(c('2026-12-10'), '2026-12-10'), 'vigente');
  assert.equal(estadoCotizacion(c('2026-12-07'), '2026-12-10'), 'vigente'); // 3 dias
  assert.equal(estadoCotizacion(c('2026-12-06'), '2026-12-10'), 'vencida'); // 4 dias
  assert.equal(estadoCotizacion(c('2026-12-12'), '2026-12-10'), 'vigente'); // de ayer a manana no es vieja
  for (const f of ['', 'ayer', '2026-02-30', '10/12/2026', undefined]) assert.equal(estadoCotizacion(c(f), '2026-12-10'), 'ilegible', String(f));
  assert.equal(estadoCotizacion(c('2026-12-10'), 'hoy'), 'ilegible');
});
