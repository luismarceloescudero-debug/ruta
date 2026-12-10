// La tabla de incertidumbre, escrita a mano como ESPECIFICACION (el sembrador de errores mutaba cada valor y nadie lo notaba).
import test from 'node:test';
import assert from 'node:assert/strict';
import { rango } from '../../src/nucleo.js';
import { safeUrl, urlBooking } from '../../src/enlaces.js';

const TABLA = {
  nafta: { supuesto: 20, oficial: 5, web: 10, manual: 10 }, peajes: { manual: 10, supuesto: 30 }, 'cruce de frontera': { supuesto: 20 },
  micro: { supuesto: 25 }, avion: { supuesto: 35 },
  alojamiento: { cotizacion: 5, web: 15, guardado: 25, ia: 25, supuesto: 40, manual: 10 }, 'noches de paso': { supuesto: 40 },
  comida: { supuesto: 25, manual: 10 }, actividades: { guardado: 20, web: 15, supuesto: 30, manual: 10 },
};

test('cada par rubro/origen aplica su porcentaje exacto (100.000 centavos en una fila)', () => {
  for (const [rubro, os] of Object.entries(TABLA)) {
    for (const [origen, p] of Object.entries(os)) {
      const r = rango([{ nombre: 'x', rubro, origen, sem: 'verde', centavos: 100000 }]);
      assert.deepEqual(r, { ok: { min: 1000 * (100 - p), prob: 100000, max: 1000 * (100 + p) } }, `${rubro}/${origen}`);
    }
  }
});

test('guardado en rojo sube la incertidumbre al 40 %, y no baja la que ya era mayor', () => {
  const g = (origen, sem) => rango([{ nombre: 'x', rubro: 'alojamiento', origen, sem, centavos: 100000 }]);
  assert.deepEqual(g('guardado', 'rojo'), { ok: { min: 60000, prob: 100000, max: 140000 } });
  assert.deepEqual(g('guardado', 'verde'), { ok: { min: 75000, prob: 100000, max: 125000 } });
  assert.deepEqual(g('supuesto', 'rojo'), { ok: { min: 60000, prob: 100000, max: 140000 } });
  assert.deepEqual(g('web', 'rojo'), { ok: { min: 85000, prob: 100000, max: 115000 } });
});

test('redondeo una sola vez y .5 sube; sin filas todo es 0', () => {
  assert.deepEqual(rango([{ nombre: 'x', rubro: 'peajes', origen: 'manual', centavos: 5 }]), { ok: { min: 5, prob: 5, max: 6 } });
  assert.deepEqual(rango([]), { ok: { min: 0, prob: 0, max: 0 } });
});

test('el punto del subdominio importa: evilbooking.com no es booking.com', () => {
  assert.equal(safeUrl('https://evilbooking.com/x'), null);
  assert.equal(safeUrl('https://m.booking.com/x'), 'https://m.booking.com/x');
});

test('1 o 0 personas piden 1 habitacion; 4 piden 2', () => {
  const hab = (p) => new URL(String(urlBooking('X', '2027-01-01', 1, p))).searchParams.get('no_rooms');
  assert.deepEqual([hab(1), hab(0), hab(4)], ['1', '1', '2']);
});
