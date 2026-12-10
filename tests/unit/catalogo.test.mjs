// Criterios L1-L7 de docs/specs/fase-3-lugares.md. Las pruebas se escribieron ANTES del codigo (el modulo no existia).
// Los textos de precio son INVENTADOS con la misma forma que los reales (los reales no se suben al repo publico).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { leerPrecio, leerEnlace, importar, promover, construirArbol, nodoEn, migas, toquesMaximos, TIPOS } from '../../src/catalogo.js';
import { safeUrl } from '../../src/enlaces.js';

const ARS = (c, desde = false) => ({ moneda: 'ARS', centavos: c, desde });

test('L2: precios en pesos, con miles, con espacio y con punto final', () => {
  assert.deepEqual(leerPrecio('$12.000 cabana para 2'), { estado: 'ok', texto: '$12.000 cabana para 2', importes: [ARS(1_200_000)] });
  assert.deepEqual(leerPrecio('$8500 (segun el reel)').importes, [ARS(850_000)]);
  assert.deepEqual(leerPrecio('$ 7.250 (segun el reel)').importes, [ARS(725_000)]);
  assert.deepEqual(leerPrecio('$ 18900.').importes, [ARS(1_890_000)]);
  assert.deepEqual(leerPrecio('Desde $21.500').importes, [ARS(2_150_000, true)]);
  assert.deepEqual(leerPrecio('$1.234,50').importes, [ARS(123_450)]);
});

test('L2: otras monedas y varios importes en un mismo texto', () => {
  assert.deepEqual(leerPrecio('USD 27 por persona').importes, [{ moneda: 'USD', centavos: 2700, desde: false }]);
  assert.deepEqual(leerPrecio('CLP 31.500 la entrada').importes, [{ moneda: 'CLP', centavos: 3_150_000, desde: false }]);
  assert.deepEqual(leerPrecio('USD 510 a pie, USD 640 a caballo').importes.map((i) => i.centavos), [51_000, 64_000]);
  const mixto = leerPrecio('vuelos desde USD 210, hostal desde $36.000').importes;
  assert.deepEqual(mixto, [{ moneda: 'USD', centavos: 21_000, desde: true }, ARS(3_600_000, true)]);
});

test('L2: vacio es sin_precio y un texto sin importe legible es no_entendido; nunca 0', () => {
  assert.equal(leerPrecio('').estado, 'sin_precio');
  assert.equal(leerPrecio('   ').estado, 'sin_precio');
  assert.deepEqual(leerPrecio('es baratisimo'), { estado: 'no_entendido', texto: 'es baratisimo', importes: [] });
  assert.equal(leerPrecio('$').estado, 'no_entendido');
  assert.equal(leerPrecio('$abc').estado, 'no_entendido');
  assert.equal(leerPrecio('35 euros').estado, 'no_entendido');
  assert.equal(leerPrecio(null).estado, 'sin_precio');
  assert.equal(leerPrecio(42).estado, 'no_entendido');
  for (const t of ['$ 0', '$0', 'USD 0']) assert.equal(leerPrecio(t).estado, 'no_entendido', `cero no es un precio: ${t}`);
});

const regs = [
  { tipo: 'gastronomia', precio: '$9000 (segun el reel)', region: 'Cuyo' },
  { tipo: 'alojamiento', precio: '', region: 'Cuyo' },
  { tipo: 'tip', precio: 'desde USD 300', region: 'Chile' },
  { tipo: 'naturaleza', precio: 'CLP 10.000 la entrada', region: 'Chile' },
];
const meta = { fuente: 'prueba', nivel: 'supuesto' };

test('L1: entradas == salidas + descartados, mismo orden, ids unicos y sin duplicar', () => {
  const r = importar(regs, meta);
  assert.equal(r.entradas, 4);
  assert.equal(r.lugares.length + r.descartados, r.entradas);
  assert.equal(r.descartados, 0);
  assert.deepEqual(r.lugares.map((l) => l.tipo), regs.map((x) => x.tipo));
  assert.equal(new Set(r.lugares.map((l) => l.id)).size, 4);
  assert.ok(r.lugares.every((l) => l.fuente === 'prueba' && l.nivel === 'supuesto'));
});

test('L1: lo que no es un registro se descarta CON aviso, nunca en silencio; no es lista = error', () => {
  const r = importar([regs[0], null, 'texto', 7, regs[1]], meta);
  assert.equal(r.entradas, 5);
  assert.equal(r.lugares.length, 2);
  assert.equal(r.descartados, 3);
  assert.equal(r.avisos.length, 3);
  assert.equal(r.lugares.length + r.descartados, r.entradas);
  assert.ok(r.avisos.every((a) => a.posicion >= 0 && a.motivo));
  assert.throws(() => importar({ no: 'lista' }, meta), /lista/);
  assert.throws(() => importar(null, meta), /lista/);
  assert.equal(importar([], meta).lugares.length, 0);
});

test('L3: tipo o region desconocidos NO se descartan ni se arreglan: quedan marcados para revisar', () => {
  const r = importar([{ tipo: 'spa', precio: '$1000', region: 'Cuyo' }, { tipo: 'tip', precio: '', region: 'Marte' }, { tipo: 'tip', precio: '' }], meta);
  assert.equal(r.descartados, 0);
  assert.equal(r.lugares.length, 3);
  assert.deepEqual(r.lugares.map((l) => l.problemas), [['tipo_desconocido'], ['region_desconocida'], ['region_desconocida']]);
  assert.equal(r.lugares[0].tipo, 'spa', 'se conserva lo que dijo el dato, no se corrige');
  assert.equal(r.lugares[1].region, 'Marte');
});

test('L2/L1: un precio que no se entiende queda en el lugar como no_entendido (visible), no se pierde', () => {
  const r = importar([{ tipo: 'tip', precio: 'baratisimo', region: 'Cuyo' }], meta);
  assert.equal(r.lugares[0].precio.estado, 'no_entendido');
  assert.equal(r.lugares[0].precio.texto, 'baratisimo');
  assert.deepEqual(r.lugares[0].problemas, []);
});

test('importar recorta espacios sobrantes de tipo y region pero no inventa campos', () => {
  const r = importar([{ tipo: ' tip ', precio: '', region: ' Cuyo ', provincia: ' Mendoza ' }], meta);
  assert.deepEqual(r.lugares[0].problemas, []);
  assert.equal(r.lugares[0].tipo, 'tip');
  assert.equal(r.lugares[0].provincia, 'Mendoza');
});

const base = importar([
  ...regs,
  { tipo: 'tip', precio: '$500', region: 'Cuyo' },
  { tipo: 'gastronomia', precio: '$700', region: 'Cuyo' },
  { tipo: 'spa', precio: '', region: 'Cuyo' },
], meta).lugares;

function sumaCoincide(n) {
  if (n.hijos.length) { assert.equal(n.hijos.reduce((s, h) => s + h.total, 0), n.total, `suma en ${n.etiqueta}`); n.hijos.forEach(sumaCoincide); }
  else assert.equal(n.lugares.length, n.total, `hoja ${n.etiqueta}`);
}

test('L4: la suma de los hijos es el total del nodo y la raiz tiene todos los lugares', () => {
  const a = construirArbol(base);
  assert.equal(a.total, base.length);
  sumaCoincide(a);
});

test('L4: sin provincia el camino es region -> tipo; con provincia aparece el nivel; maximo 3 toques', () => {
  const a = construirArbol(base);
  assert.equal(toquesMaximos(a), 2);
  assert.ok(a.hijos.some((h) => h.etiqueta === 'Para revisar'), 'los problemas se agrupan visibles');
  const conProv = importar([{ tipo: 'tip', precio: '', region: 'Cuyo', provincia: 'Mendoza' }, { tipo: 'tip', precio: '', region: 'Cuyo' }], meta).lugares;
  const b = construirArbol(conProv);
  assert.equal(toquesMaximos(b), 3);
  const cuyo = b.hijos.find((h) => h.etiqueta === 'Cuyo');
  assert.deepEqual(cuyo.hijos.map((h) => h.etiqueta).sort(), ['Mendoza', 'Sin provincia']);
  sumaCoincide(b);
});

test('L5: las migas dicen donde estas y cada ancestro se alcanza con su propio camino', () => {
  const a = construirArbol(base);
  const cuyo = a.hijos.find((h) => h.etiqueta === 'Cuyo');
  const gastro = cuyo.hijos.find((h) => h.clave === 'gastronomia');
  const m = migas(a, [cuyo.clave, gastro.clave]);
  assert.deepEqual(m.map((x) => x.etiqueta), ['Lugares', 'Cuyo', TIPOS.gastronomia]);
  assert.deepEqual(m.map((x) => x.camino), [[], [cuyo.clave], [cuyo.clave, gastro.clave]]);
  for (const x of m) assert.ok(nodoEn(a, x.camino), 'cada miga lleva a un nodo real');
  assert.equal(nodoEn(a, ['no-existe']), null);
});

test('L6: el filtro Tips deja solo tips, recalcula los conteos y al sacarlo vuelve todo', () => {
  const todos = construirArbol(base);
  const tips = construirArbol(base, { soloTips: true });
  const cuantos = base.filter((l) => l.tipo === 'tip').length;
  assert.equal(tips.total, cuantos);
  assert.ok(cuantos > 0 && cuantos < base.length);
  sumaCoincide(tips);
  const hojas = [];
  (function r(n) { n.hijos.length ? n.hijos.forEach(r) : hojas.push(...n.lugares); })(tips);
  assert.ok(hojas.every((l) => l.tipo === 'tip'));
  assert.equal(construirArbol(base, { soloTips: false }).total, todos.total);
});

test('L1/L2 sobre los 79 reales (solo en la PC del dueño; en la CI publica se saltea y lo dice)', { skip: !existsSync('privado/datos-reales/d1-lugares.json') && 'privado/ no existe (CI publica)' }, () => {
  const crudo = JSON.parse(readFileSync('privado/datos-reales/d1-lugares.json', 'utf8'));
  const r = importar(crudo, { fuente: 'ruta-2027', nivel: 'reel' });
  assert.equal(r.entradas, 79);
  assert.equal(r.lugares.length, 79);
  assert.equal(r.descartados, 0);
  assert.equal(r.lugares.filter((l) => l.problemas.length).length, 0, 'tipos y regiones conocidos');
  assert.equal(r.lugares.filter((l) => l.precio.estado === 'no_entendido').length, 0, 'ningun precio sin entender');
  const a = construirArbol(r.lugares);
  assert.equal(a.total, 79);
  sumaCoincide(a);
  assert.ok(toquesMaximos(a) <= 3);
});

test('los datos de demostracion del repo cumplen lo mismo (corren tambien en la CI)', () => {
  const crudo = JSON.parse(readFileSync('public/datos/catalogo.json', 'utf8'));
  const r = importar(crudo.lugares, { fuente: crudo.fuente, nivel: crudo.nivel });
  assert.equal(r.descartados, 0);
  assert.equal(r.lugares.length, crudo.lugares.length);
  assert.ok(r.lugares.length >= 20);
  assert.equal(r.lugares.filter((l) => l.problemas.length).length, 0);
  assert.equal(crudo.nivel, 'supuesto');
  assert.ok(toquesMaximos(construirArbol(r.lugares)) <= 3);
});

// ---- Ampliacion del 11/12 (L12-L16): pistas y enlaces de cualquier sitio ----
test('L13: enlaces https de cualquier sitio; reconoce Instagram y YouTube; rechaza lo demas', () => {
  assert.deepEqual(leerEnlace('https://www.youtube.com/watch?v=abc123'), { url: 'https://www.youtube.com/watch?v=abc123', host: 'www.youtube.com', fuente: 'youtube' });
  assert.equal(leerEnlace('https://youtu.be/abc').fuente, 'youtube');
  assert.equal(leerEnlace('https://www.instagram.com/reel/XYZ/').fuente, 'instagram');
  assert.equal(leerEnlace('https://blog.ejemplo.com.ar/nota').fuente, 'otro');
  for (const malo of ['http://ejemplo.com', 'javascript:alert(1)', ['https://user:', 'clave', '@ejemplo.com'].join(''), 'no es un enlace', '', 'ftp://x.com', 'https://']) assert.equal(leerEnlace(malo), null, malo);
});

test('L16: safeUrl con hosts = null acepta cualquier https y sigue rechazando lo peligroso; con lista no cambia', () => {
  assert.equal(safeUrl('https://blog.ejemplo.com/x', null), 'https://blog.ejemplo.com/x');
  for (const malo of ['http://blog.ejemplo.com', 'javascript:alert(1)', 'data:text/html,hola', ['https://u:', 'p', '@ejemplo.com'].join(''), 'nada']) assert.equal(safeUrl(malo, null), null, malo);
  assert.equal(safeUrl('https://blog.ejemplo.com/x'), null, 'sin pedirlo, la lista blanca sigue mandando');
  assert.ok(safeUrl('https://www.booking.com/x'));
});

test('L12/L13: nombre => lugar, sin nombre => pista; los enlaces se leen y los malos dejan el registro en revisar', () => {
  const r = importar([
    { tipo: 'gastronomia', region: 'Cuyo', precio: '$5000', nombre: ' Parrilla Demo ', enlace: 'https://www.youtube.com/watch?v=1' },
    { tipo: 'gastronomia', region: 'Cuyo', precio: '$5000', enlaces: ['https://www.instagram.com/reel/A/', 'https://blog.ejemplo.com/n'], nota: 'dicen que es buenisimo' },
    { tipo: 'tip', region: 'Cuyo', precio: '', enlace: 'javascript:alert(1)' },
    { tipo: 'tip', region: 'Cuyo', precio: '' },
  ], meta);
  assert.equal(r.descartados, 0);
  const [a, b, c, d] = r.lugares;
  assert.equal(a.estado, 'lugar'); assert.equal(a.nombre, 'Parrilla Demo'); assert.equal(a.enlaces[0].fuente, 'youtube');
  assert.equal(b.estado, 'pista'); assert.deepEqual(b.enlaces.map((e) => e.fuente), ['instagram', 'otro']); assert.equal(b.nota, 'dicen que es buenisimo');
  assert.deepEqual(c.problemas, ['enlace_invalido']); assert.deepEqual(c.enlaces, []); assert.deepEqual(c.enlacesRechazados, ['javascript:alert(1)']);
  assert.equal(d.estado, 'pista'); assert.deepEqual(d.enlaces, []);
});

test('L12: los 79 de ruta-2027 (y los de demostracion sin nombre) son pistas', { skip: !existsSync('privado/datos-reales/d1-lugares.json') && 'privado/ no existe (CI publica)' }, () => {
  const r = importar(JSON.parse(readFileSync('privado/datos-reales/d1-lugares.json', 'utf8')), { fuente: 'ruta-2027', nivel: 'reel' });
  assert.equal(r.lugares.filter((l) => l.estado === 'pista').length, 79);
  assert.equal(construirArbol(r.lugares, { estado: 'lugar' }).total, 0);
  assert.equal(construirArbol(r.lugares, { estado: 'pista' }).total, 79);
});

test('L14: promover una pista a lugar pide nombre, queda manual y suma enlaces sin perder los viejos', () => {
  const pista = importar([{ tipo: 'gastronomia', region: 'Cuyo', precio: '$900', enlace: 'https://www.instagram.com/reel/A/' }], { fuente: 'x', nivel: 'reel' }).lugares[0];
  assert.deepEqual(promover(pista, { nombre: '   ', enlaces: [] }), { error: 'nombre_vacio' });
  assert.deepEqual(promover(pista, { nombre: 'Parrilla Demo', enlaces: ['nada'] }), { error: 'enlace_invalido' });
  const { ok } = promover(pista, { nombre: ' Parrilla Demo ', enlaces: ['https://parrilla.ejemplo.com.ar'] });
  assert.equal(ok.estado, 'lugar'); assert.equal(ok.nombre, 'Parrilla Demo'); assert.equal(ok.nivel, 'manual');
  assert.deepEqual(ok.enlaces.map((e) => e.fuente), ['instagram', 'otro']);
  assert.equal(ok.id, pista.id); assert.equal(pista.estado, 'pista', 'no modifica el original');
});

test('L15: el arbol se arma por estado, con Tips y migas; las sumas siguen cerrando', () => {
  const mezcla = importar([
    { tipo: 'gastronomia', region: 'Cuyo', precio: '$1', nombre: 'A' }, { tipo: 'tip', region: 'Cuyo', precio: '', nombre: 'B' },
    { tipo: 'gastronomia', region: 'Cuyo', precio: '$2' }, { tipo: 'tip', region: 'Chile', precio: '' }, { tipo: 'spa', region: 'Cuyo', precio: '' },
  ], meta).lugares;
  const L = construirArbol(mezcla, { estado: 'lugar' }), P = construirArbol(mezcla, { estado: 'pista' }), T = construirArbol(mezcla);
  assert.equal(L.total, 2); assert.equal(P.total, 3); assert.equal(T.total, 5);
  sumaCoincide(L); sumaCoincide(P);
  assert.equal(construirArbol(mezcla, { estado: 'pista', soloTips: true }).total, 1);
  assert.ok(P.hijos.some((h) => h.etiqueta === 'Para revisar'));
});

test('L14: lo guardado de «pista a lugar» se aplica solo al id que corresponde y no se pierde si el id ya no esta', async () => {
  const { claveDe, aplicarPromovidos, crearGuardado } = await import('../../src/lugares-edicion.js');
  assert.notEqual(claveDe('[1]'), claveDe('[2]'));
  assert.equal(claveDe('[1]'), claveDe('[1]'));
  const a = importar([{ tipo: 'tip', region: 'Cuyo', precio: '' }], { fuente: 'x', nivel: 'reel', prefijo: claveDe('A') }).lugares;
  const b = importar([{ tipo: 'tip', region: 'Cuyo', precio: '' }], { fuente: 'x', nivel: 'reel', prefijo: claveDe('B') }).lugares;
  assert.notEqual(a[0].id, b[0].id, 'dos archivos distintos no comparten ids');
  const guardado = { [a[0].id]: { nombre: 'Lugar A', enlaces: [] }, 'viejo-001': { nombre: 'Huerfano', enlaces: [] } };
  assert.equal(aplicarPromovidos(a, guardado)[0].estado, 'lugar');
  assert.equal(aplicarPromovidos(b, guardado)[0].estado, 'pista');
  const mem = new Map(); const almacen = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  const g = crearGuardado(almacen);
  assert.equal(g.guardarPromovidos(guardado), true);
  assert.deepEqual(crearGuardado(almacen).promovidos(), guardado, 'sobrevive a recargar y conserva el huerfano');
  assert.equal(crearGuardado(null).guardarPistas([]), false, 'sin almacenamiento lo dice, no finge');
});
