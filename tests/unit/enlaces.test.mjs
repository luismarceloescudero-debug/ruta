// E01: los enlaces externos llevan al host esperado y con las fechas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { safeUrl, urlBooking, sumarDias } from '../../src/enlaces.js';

test('safeUrl solo deja pasar https a hosts de la lista', () => {
  assert.equal(safeUrl('https://www.booking.com/x'), 'https://www.booking.com/x');
  for (const malo of ['http://www.booking.com/x', 'javascript:alert(1)', 'https://booking.com.evil.com/x', 'https://evil.com/?u=booking.com',
    'https://user:pw' + '@' + 'booking.com/x', 'data:text/html,hola', '//booking.com/x', 'no es una url', '']) {
    assert.equal(safeUrl(malo), null, malo);
  }
});
test('sumarDias cruza mes, anio y bisiesto', () => {
  assert.equal(sumarDias('2026-12-30', 3), '2027-01-02');
  assert.equal(sumarDias('2028-02-27', 2), '2028-02-29');
  assert.equal(sumarDias('2027-02-26', 3), '2027-03-01');
});
test('Reservar: host booking.com, fechas de entrada y salida, personas y habitaciones', () => {
  const u = new URL(String(urlBooking('San Rafael, Mendoza', '2027-02-05', 5, 3)));
  assert.equal(u.hostname, 'www.booking.com');
  assert.equal(u.searchParams.get('ss'), 'San Rafael, Mendoza');
  assert.equal(u.searchParams.get('checkin'), '2027-02-05');
  assert.equal(u.searchParams.get('checkout'), '2027-02-10');
  assert.equal(u.searchParams.get('group_adults'), '3');
  assert.equal(u.searchParams.get('no_rooms'), '2');
});
