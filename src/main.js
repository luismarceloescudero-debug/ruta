import { rango, aMoneda } from './nucleo.js';
import { urlBooking } from './enlaces.js';

const MONEDAS = ['ARS', 'USD', 'CLP'];
const FMT = {
  ARS: new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }),
  USD: new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }),
  CLP: new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }),
};
const TEXTO_ERROR = {
  moneda_desconocida: 'dato sin moneda conocida', cotizacion_faltante: 'falta la cotización',
  cotizacion_invalida: 'la cotización no es válida', centavos_invalidos: 'un importe no es válido',
  rubro_origen_desconocido: 'un rubro u origen no es conocido',
};

function h(tag, props, ...hijos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const c of hijos.flat()) el.append(c);
  return el;
}

const json = (n) => fetch(`./datos/${n}.json`).then((r) => { if (!r.ok) throw new Error(`No se pudo leer ${n}`); return r.json(); });
const estado = { sel: null, mon: 'ARS', datos: null, mapa: null };

function montarMapa(el, geom) {
  if (!document.querySelector('link[href$="maplibre-gl.css"]')) document.head.append(h('link', { rel: 'stylesheet', href: './vendor/maplibre-gl.css' }));
  return import('./vendor/maplibre-gl.mjs').then((ml) => {
    const coords = geom.map(([la, lo]) => [lo, la]);
    const dark = matchMedia('(prefers-color-scheme: dark)').matches;
    estado.mapa?.remove();
    const mapa = new ml.Map({
      container: el, attributionControl: false,
      style: { version: 8,
        sources: { ruta: { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } } },
          puntas: { type: 'geojson', data: { type: 'FeatureCollection', features: [coords[0], coords.at(-1)].map((c) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: c } })) } } },
        layers: [
          { id: 'fondo', type: 'background', paint: { 'background-color': dark ? '#1d2b24' : '#e8efe6' } },
          { id: 'ruta-borde', type: 'line', source: 'ruta', paint: { 'line-color': dark ? '#0d1a14' : '#ffffff', 'line-width': 8 } },
          { id: 'ruta', type: 'line', source: 'ruta', paint: { 'line-color': dark ? '#6fcaa4' : '#1f5f4a', 'line-width': 4 } },
          { id: 'puntas', type: 'circle', source: 'puntas', paint: { 'circle-radius': 7, 'circle-color': '#d9822b', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } }] },
    });
    const lons = coords.map((c) => c[0]), lats = coords.map((c) => c[1]);
    const encuadrar = () => { mapa.resize(); mapa.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: 32, animate: false }); };
    encuadrar();
    estado.ro?.disconnect();
    estado.ro = new ResizeObserver(encuadrar); // el recuadro cambia de tamaño al acomodarse la pantalla: el mapa lo sigue
    estado.ro.observe(el);
    estado.mapa = mapa;
  });
}

function pintar() {
  const { datos, mon } = estado;
  const e = datos.escapadas.find((x) => x.id === estado.sel);
  const r = rango(e.filas);
  const mostrar = (c) => { const x = aMoneda(c, 'ARS', mon, datos.cotizaciones); return x.ok !== undefined ? FMT[mon].format(x.ok / 100) : `— (${TEXTO_ERROR[x.error]})`; };
  const supuestos = e.filas.filter((f) => f.origen === 'supuesto').length;
  const reservar = urlBooking(e.destino, e.fecha, e.noches, e.personas);
  const cot = mon === 'ARS' ? null : datos.cotizaciones[mon];
  const mapaEl = h('div', { id: 'mapa', role: 'img', 'aria-label': `Mapa de la ruta a ${e.destino}` });
  const raiz = document.getElementById('raiz');
  raiz.replaceChildren(h('main', { class: 'app' },
    h('h1', null, 'RUTA · presupuesto de la escapada'),
    h('div', { class: 'tabs', role: 'group', 'aria-label': 'Escapada' },
      datos.escapadas.map((x) => h('button', { 'aria-pressed': String(x.id === e.id), onClick: () => { estado.sel = x.id; pintar(); } }, x.nombre))),
    h('section', { class: 'tarjeta' },
      h('div', { class: 'monedas', role: 'group', 'aria-label': 'Moneda' },
        MONEDAS.map((k) => h('button', { 'aria-pressed': String(k === mon), onClick: () => { estado.mon = k; pintar(); } }, k))),
      r.error ? h('p', { class: 'error', role: 'alert' }, `No se puede calcular: ${TEXTO_ERROR[r.error]}.`) : [
        h('p', { class: 'fecha' }, `${e.destino} · ${e.noches} noches · ${e.personas} personas · desde ${e.fecha}`),
        h('div', { class: 'total', 'data-testid': 'total' }, mostrar(r.ok.prob)),
        h('div', { class: 'rango', 'data-testid': 'rango' }, `Entre ${mostrar(r.ok.min)} y ${mostrar(r.ok.max)}`),
        h('p', { class: 'aviso' }, `${supuestos} de ${e.filas.length} filas son supuestos.`),
        cot ? h('p', { class: 'nota' }, `Cotización ${mon}: ${cot.valor} pesos, del ${cot.fecha} (${cot.fuente}).`) : '',
        h('table', null,
          h('thead', null, h('tr', null, h('th', null, 'Concepto'), h('th', { class: 'num' }, 'Importe'))),
          h('tbody', null, e.filas.map((f) => h('tr', null, h('td', null, f.nombre, h('div', { class: 'origen' }, `${f.rubro} · ${f.origen}`)), h('td', { class: 'num' }, mostrar(f.centavos)))))),
        h('p', { class: 'nota' }, 'Cada fila se redondea sola; el total sale del total en pesos.')]),
    h('section', null, mapaEl, h('p', { class: 'nota mapa-nota' }, 'Ruta guardada: se ve sin conexión.')),
    h('div', { class: 'pie' }, reservar ? h('a', { class: 'reservar', href: reservar, target: '_blank', rel: 'noopener noreferrer' }, 'Reservar en Booking') : h('p', { class: 'error' }, 'Enlace de reserva no válido.'))));
  const ruta = datos.rutas.find((x) => x.id === e.ruta);
  if (ruta) montarMapa(mapaEl, ruta.geom);
}

Promise.all([json('escapadas'), json('rutas'), json('cotizaciones')])
  .then(([escapadas, rutas, cotizaciones]) => { estado.datos = { escapadas, rutas, cotizaciones }; estado.sel = escapadas[0].id; pintar(); })
  .catch((err) => { const r = document.getElementById('raiz'); r.textContent = `No se pudo iniciar: ${err.message}`; r.className = 'error'; });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Sin service worker: la app sigue andando con red', e));
