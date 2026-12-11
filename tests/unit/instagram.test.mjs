// Criterios L17-L21 de docs/specs/fase-3-lugares.md. Todo el contenido es INVENTADO con la forma del export de Instagram.
import test from 'node:test';
import assert from 'node:assert/strict';
import { arreglarTexto, leerColecciones, COLECCIONES_VIAJE } from '../../src/instagram.js';
import { importar } from '../../src/catalogo.js';

const roto = (s) => Buffer.from(s, 'utf8').toString('latin1'); // como llega el export: UTF-8 leido como latin1
const item = (url, desc, usuario = 'cuenta_demo') => ({ dict: [
  { label: roto('URL'), value: url, href: url }, { label: roto('Descripción'), value: roto(desc) }, { label: roto('Título'), value: '' },
  { dict: [], title: 'Hashtags' },
  { dict: [{ dict: [{ label: 'URL', value: `https://www.instagram.com/${usuario}/` }, { label: 'Nombre', value: roto('Cuenta Demo ñandú') }, { label: roto('Nombre de usuario'), value: usuario }], title: '' }], title: 'Propietario' },
], title: '' });
const coleccion = (nombre, items) => ({ timestamp: 1, media: [], label_values: [{ label: 'Nombre', value: roto(nombre) }, { dict: items, title: 'Elementos' }] });
const reel = (c) => `https://www.instagram.com/reel/${c}/`;

test('L17: arregla texto doble codificado y deja como esta lo que no se puede arreglar', () => {
  assert.equal(arreglarTexto(roto('Descripción de la cabaña ñandú 🌿')), 'Descripción de la cabaña ñandú 🌿');
  assert.equal(arreglarTexto('texto normal sin tildes'), 'texto normal sin tildes');
  assert.equal(arreglarTexto('Ya está bien: ñ'), 'Ya está bien: ñ', 'texto ya correcto no se rompe');
  assert.equal(arreglarTexto(undefined), '');
});

const demo = [
  coleccion('Escapadas ', [
    item(reel('AAA'), 'Cabañas en Villa La Angostura, desde $48.000 la noche. Reservas 3510000000'),
    item(reel('BBB'), 'Una cascada increíble en Mendoza para visitar en el día'),
    item(reel('CCC'), 'Lo mejor de este lugar, no te lo pierdas'),
  ]),
  coleccion('Restobar', [item(reel('AAA'), 'Cabañas en Villa La Angostura, desde $48.000 la noche'), item(reel('DDD'), 'Menú de tres pasos en Córdoba, $33.500 por persona')]),
  coleccion('Tips Financieros', [item(reel('ZZZ'), 'Ahorrá en dólares')]),
];

test('L18: solo las colecciones pedidas, un reel en dos colecciones da una sola pista, y nada se pierde sin aviso', () => {
  const r = leerColecciones(demo, { colecciones: COLECCIONES_VIAJE });
  assert.deepEqual(COLECCIONES_VIAJE, ['Escapadas', 'Para viajar', 'Excursiones', 'Restobar']);
  assert.equal(r.entradas, 5, 'AAA, BBB, CCC, AAA, DDD');
  assert.equal(r.registros.length, 4);
  assert.equal(r.registros.length + r.repetidas + r.descartadas, r.entradas);
  const a = r.registros.find((x) => x.enlaces[0] === reel('AAA'));
  assert.deepEqual(a.colecciones, ['Escapadas', 'Restobar']);
  assert.ok(!r.registros.some((x) => x.enlaces[0] === reel('ZZZ')), 'Tips Financieros no se pidio');
  assert.deepEqual(leerColecciones(demo, { colecciones: ['No existe'] }).faltantes, ['No existe'], 'una coleccion pedida que no esta se avisa');
});

test('L18: un item sin enlace se descarta CON aviso', () => {
  const sinUrl = { dict: [{ label: roto('Descripción'), value: 'sin enlace' }], title: '' };
  const r = leerColecciones([coleccion('Escapadas', [sinUrl, item(reel('EEE'), 'algo en Salta')])], { colecciones: ['Escapadas'] });
  assert.equal(r.registros.length, 1);
  assert.equal(r.descartadas, 1);
  assert.equal(r.avisos.length, 1);
});

test('L19: tipo y region solo por reglas escritas; sin regla quedan vacios (a revisar)', () => {
  const r = leerColecciones(demo, { colecciones: COLECCIONES_VIAJE });
  const por = (c) => r.registros.find((x) => x.enlaces[0] === reel(c));
  assert.equal(por('AAA').tipo, 'alojamiento'); assert.equal(por('AAA').region, 'Patagonia');
  assert.equal(por('BBB').tipo, 'naturaleza'); assert.equal(por('BBB').region, 'Cuyo');
  assert.equal(por('CCC').tipo, ''); assert.equal(por('CCC').region, '');
  assert.equal(por('DDD').tipo, 'gastronomia'); assert.equal(por('DDD').region, 'Centro');
  const imp = importar(r.registros, { fuente: 'x', nivel: 'reel' });
  assert.deepEqual(imp.lugares.find((l) => l.enlaces[0].url === reel('CCC')).problemas, ['tipo_desconocido', 'region_desconocida']);
  assert.equal(imp.descartados, 0);
});

test('L20: el precio sale de un importe con moneda, nunca de un numero suelto como un telefono', () => {
  const r = leerColecciones(demo, { colecciones: COLECCIONES_VIAJE });
  const por = (c) => r.registros.find((x) => x.enlaces[0] === reel(c));
  assert.equal(por('AAA').precio, '$48.000');
  assert.equal(por('DDD').precio, '$33.500');
  assert.equal(por('BBB').precio, '');
  const solo = leerColecciones([coleccion('Escapadas', [item(reel('FFF'), 'Escribinos al 3510000000 o al 11 5555 5555')])], { colecciones: ['Escapadas'] });
  assert.equal(solo.registros[0].precio, '');
});

test('L21: conserva enlace al reel y al perfil, cuenta, nota recortada y colecciones; no inventa nombre', () => {
  const larga = 'palabra '.repeat(100) + 'cabaña en Salta';
  const r = leerColecciones([coleccion('Escapadas', [item(reel('GGG'), larga, 'otra_cuenta')])], { colecciones: ['Escapadas'] });
  const x = r.registros[0];
  assert.deepEqual(x.enlaces, [reel('GGG'), 'https://www.instagram.com/otra_cuenta/']);
  assert.equal(x.cuenta, '@otra_cuenta (Cuenta Demo ñandú)');
  assert.ok(x.nota.length <= 281 && x.nota.endsWith('…'));
  assert.equal(x.nombre, undefined);
  assert.deepEqual(x.colecciones, ['Escapadas']);
  const lug = importar(r.registros, { fuente: 'x', nivel: 'reel' }).lugares[0];
  assert.equal(lug.estado, 'pista'); assert.equal(lug.cuenta, '@otra_cuenta (Cuenta Demo ñandú)'); assert.equal(lug.enlaces.length, 2);
});
