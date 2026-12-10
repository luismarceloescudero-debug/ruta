// Mapa de la ruta con MapLibre (cargado recien cuando hace falta). HOY el fondo es liso y la ruta es una linea recta estimada:
// no hay calles ni teselas todavia. El mapa real (calles, pueblos, ruta por camino) necesita datos y un servicio que decide el dueño.
// El estilo se arma en una sola funcion (estiloMapa): ahi se enchufan las teselas reales cuando existan.
import { h } from './ui.js';
import { interpolar } from './geo.js';

/** @type {{ mapa: any, ro: ResizeObserver | null }} */
const vivo = { mapa: null, ro: null };

/** @param {boolean} oscuro @param {[number, number][]} linea [lon, lat] @param {[number, number][]} paradas @param {[number, number][]} extremos */
function estiloMapa(oscuro, linea, paradas, extremos) {
  const punto = (c) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: c } });
  return {
    version: 8,
    sources: {
      ruta: { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: linea } } },
      paradas: { type: 'geojson', data: { type: 'FeatureCollection', features: paradas.map(punto) } },
      extremos: { type: 'geojson', data: { type: 'FeatureCollection', features: extremos.map((c, i) => ({ ...punto(c), properties: { x: i === 0 ? 1 : 0 } })) } }, // x = 1 es la salida (verde)
    },
    layers: [
      { id: 'fondo', type: 'background', paint: { 'background-color': oscuro ? '#10182f' : '#e9f0ff' } },
      { id: 'ruta-borde', type: 'line', source: 'ruta', paint: { 'line-color': oscuro ? '#0b1020' : '#ffffff', 'line-width': 9 } },
      { id: 'ruta', type: 'line', source: 'ruta', paint: { 'line-color': oscuro ? '#6ea8ff' : '#2f6fed', 'line-width': 4, 'line-dasharray': [2, 1.4] } },
      { id: 'paradas', type: 'circle', source: 'paradas', paint: { 'circle-radius': 6, 'circle-color': '#ffb020', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } },
      { id: 'extremos', type: 'circle', source: 'extremos', paint: { 'circle-radius': 9, 'circle-color': ['case', ['==', ['get', 'x'], 1], '#12a074', '#e5484d'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } },
    ],
  };
}

/**
 * @param {HTMLElement} el @param {{ origen: {lat:number,lon:number}, destino: {lat:number,lon:number}, paradasTramos: number }} datos
 */
export function montarMapa(el, { origen, destino, paradasTramos }) {
  if (!document.querySelector('link[href$="maplibre-gl.css"]')) document.head.append(h('link', { rel: 'stylesheet', href: './vendor/maplibre-gl.css' }));
  return import('./vendor/maplibre-gl.mjs').then((ml) => {
    const linea = interpolar(origen, destino, 32).map(([la, lo]) => /** @type {[number, number]} */ ([lo, la]));
    const paradas = Array.from({ length: Math.max(0, paradasTramos - 1) }, (_, i) => linea[Math.round(((i + 1) / paradasTramos) * 32)]);
    const oscuro = document.documentElement.dataset.tema === 'oscuro';
    vivo.mapa?.remove();
    const mapa = new ml.Map({ container: el, attributionControl: false, style: estiloMapa(oscuro, linea, paradas, [linea[0], linea[32]]), interactive: true });
    const lons = linea.map((c) => c[0]), lats = linea.map((c) => c[1]);
    const encuadrar = () => { mapa.resize(); mapa.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: 40, animate: false }); };
    encuadrar();
    vivo.ro?.disconnect();
    vivo.ro = new ResizeObserver(encuadrar);
    vivo.ro.observe(el);
    vivo.mapa = mapa;
  });
}
