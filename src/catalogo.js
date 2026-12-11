// Catalogo de lugares: leer precios en texto, importar sin perder nada y armar el arbol de niveles. Sin DOM, sin red.
// Regla de la casa: un dato que no se entiende queda VISIBLE (estado, problemas, avisos); nunca se descarta en silencio ni se rellena.

/** @typedef {{ moneda: 'ARS'|'USD'|'CLP', centavos: number, desde: boolean }} Importe */
/** @typedef {{ estado: 'ok'|'sin_precio'|'no_entendido', texto: string, importes: Importe[] }} Precio */
/** @typedef {{ url: string, host: string, fuente: 'instagram'|'youtube'|'otro' }} Enlace */
/** @typedef {{ id: string, estado: 'lugar'|'pista', nombre?: string, nota?: string, cuenta?: string, colecciones?: string[], tipo: string, region: string, provincia?: string, precio: Precio, enlaces: Enlace[], enlacesRechazados?: string[], fuente: string, nivel: string, problemas: string[] }} LugarCatalogo */
/** @typedef {{ clave: string, etiqueta: string, total: number, hijos: Nodo[], lugares: LugarCatalogo[] }} Nodo */

export const TIPOS = { gastronomia: 'Gastronomía', alojamiento: 'Alojamiento', tip: 'Tips', naturaleza: 'Naturaleza', experiencia: 'Experiencias' };
export const REGIONES = ['Cuyo', 'Centro', 'Patagonia', 'Noroeste', 'Noreste', 'Chile', 'Uruguay', 'Brasil', 'Otro país'];
export const NIVELES = ['supuesto', 'reel', 'manual', 'publicado', 'confirmado'];
import { safeUrl } from './enlaces.js';
const MONEDAS = { '$': 'ARS', ars: 'ARS', usd: 'USD', 'u$s': 'USD', 'us$': 'USD', clp: 'CLP' };

/** Numero escrito a la argentina a centavos enteros, o null si no se entiende (miles con punto, decimales con coma). @param {string} s */
function aCentavos(s) {
  const n = s.replace(/[.,]+$/, '');
  let ent, dec = '';
  if (/^\d+$/.test(n)) ent = n;
  else if (/^\d{1,3}(\.\d{3})+$/.test(n)) ent = n.replaceAll('.', '');
  else if (/^(\d+|\d{1,3}(\.\d{3})+),\d{1,2}$/.test(n)) [ent, dec] = n.replaceAll('.', '').split(',');
  else return null;
  const c = Number(ent) * 100 + Number(dec.padEnd(2, '0'));
  return Number.isSafeInteger(c) && c > 0 ? c : null;
}

/** Lee un precio escrito a mano («$12.000 cabaña», «USD 510 a pie, USD 640 a caballo»). Nunca devuelve 0 ni inventa.
 * @param {unknown} entrada @returns {Precio} */
export function leerPrecio(entrada) {
  if (entrada == null) return { estado: 'sin_precio', texto: '', importes: [] };
  if (typeof entrada !== 'string') return { estado: 'no_entendido', texto: String(entrada), importes: [] };
  const texto = entrada.trim();
  if (!texto) return { estado: 'sin_precio', texto, importes: [] };
  const importes = [];
  let malo = false, previo = 0;
  for (const m of texto.matchAll(/(USD|U\$S|US\$|CLP|ARS|\$)\s*(\d[\d.,]*)/gi)) {
    const centavos = aCentavos(m[2]);
    if (centavos === null) malo = true;
    else importes.push({ moneda: MONEDAS[m[1].toLowerCase()], centavos, desde: /\bdesde\b/i.test(texto.slice(previo, m.index)) });
    previo = m.index + m[0].length;
  }
  return importes.length && !malo ? { estado: 'ok', texto, importes } : { estado: 'no_entendido', texto, importes: [] };
}

/** Enlace de cualquier sitio https (reel, YouTube, blog, web oficial). Devuelve null si no sirve: nunca se arregla ni se acepta a medias.
 * @param {unknown} texto @returns {Enlace | null} */
export function leerEnlace(texto) {
  const url = typeof texto === 'string' ? safeUrl(texto.trim(), null) : null;
  if (!url) return null;
  const host = new URL(url).hostname;
  const sitio = (d) => host === d || host.endsWith(`.${d}`);
  return { url, host, fuente: sitio('instagram.com') ? 'instagram' : sitio('youtube.com') || host === 'youtu.be' ? 'youtube' : 'otro' };
}

const crudos = (v) => (v == null || v === '' ? [] : Array.isArray(v) ? v : [v]).map((e) => (e && typeof e === 'object' ? e.url : e)).filter((e) => e != null && String(e).trim() !== '');

/** Importa una lista cruda. Entradas = lugares + descartados; todo descarte lleva su aviso. Lo desconocido se marca, no se arregla.
 * @param {unknown} lista @param {{ fuente: string, nivel: string, prefijo?: string }} meta
 * @returns {{ entradas: number, lugares: LugarCatalogo[], descartados: number, avisos: { posicion: number, motivo: string }[] }} */
export function importar(lista, { fuente, nivel, prefijo = 'l' }) {
  if (!Array.isArray(lista)) throw new Error('Se esperaba una lista de lugares');
  const lugares = [], avisos = [];
  lista.forEach((r, i) => {
    if (r === null || typeof r !== 'object' || Array.isArray(r)) { avisos.push({ posicion: i, motivo: 'no es un registro (objeto con tipo, region y precio)' }); return; }
    const texto = (v) => (typeof v === 'string' ? v.trim() : '');
    const tipo = texto(r.tipo), region = texto(r.region), provincia = texto(r.provincia);
    const problemas = [], nombre = texto(r.nombre), nota = texto(r.nota), cuenta = texto(r.cuenta);
    const colecciones = Array.isArray(r.colecciones) ? r.colecciones.filter((c) => typeof c === 'string' && c.trim()).map((c) => c.trim()) : [];
    if (!(tipo in TIPOS)) problemas.push('tipo_desconocido');
    if (!REGIONES.includes(region)) problemas.push('region_desconocida');
    const leidos = [...crudos(r.enlaces), ...crudos(r.enlace)].map((e) => [String(e), leerEnlace(e)]);
    const enlaces = leidos.filter(([, e]) => e).map(([, e]) => e), rechazados = leidos.filter(([, e]) => !e).map(([t]) => t);
    if (rechazados.length) problemas.push('enlace_invalido');
    lugares.push({
      id: `${prefijo}-${String(i + 1).padStart(3, '0')}`, estado: nombre ? 'lugar' : 'pista', ...(nombre ? { nombre } : {}), ...(nota ? { nota } : {}), ...(cuenta ? { cuenta } : {}), ...(colecciones.length ? { colecciones } : {}),
      tipo, region, ...(provincia ? { provincia } : {}), precio: leerPrecio(r.precio), enlaces, ...(rechazados.length ? { enlacesRechazados: rechazados } : {}), fuente, nivel, problemas,
    });
  });
  return { entradas: lista.length, lugares, descartados: avisos.length, avisos };
}

/** Pasa una pista a lugar: pide nombre, queda de nivel manual y suma enlaces sin perder los que tenia. No toca el original.
 * @param {LugarCatalogo} l @param {{ nombre: string, enlaces: string[] }} datos @returns {{ ok: LugarCatalogo } | { error: 'nombre_vacio' | 'enlace_invalido' }} */
export function promover(l, { nombre, enlaces }) {
  const n = String(nombre ?? '').trim();
  if (!n) return { error: 'nombre_vacio' };
  const nuevos = crudos(enlaces).map(leerEnlace);
  if (nuevos.some((e) => !e)) return { error: 'enlace_invalido' };
  return { ok: { ...l, nombre: n, estado: 'lugar', nivel: 'manual', enlaces: [...l.enlaces, ...nuevos] } };
}

const nodo = (clave, etiqueta, lugares, hijos = []) => ({ clave, etiqueta, total: lugares.length, hijos, lugares: hijos.length ? [] : lugares });
const agrupar = (ls, f) => { const m = new Map(); for (const l of ls) { const k = f(l); (m.get(k) ?? m.set(k, []).get(k)).push(l); } return m; };
const porTamano = (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'es');

function porTipo(ls) {
  const g = agrupar(ls, (l) => l.tipo);
  return Object.keys(TIPOS).filter((t) => g.has(t)).map((t) => nodo(t, TIPOS[t], g.get(t)));
}

/** Arbol de niveles: region -> provincia (solo si algun lugar de la region la trae) -> tipo. Los lugares con problemas van a «Para revisar».
 * @param {LugarCatalogo[]} lugares @param {{ soloTips?: boolean, estado?: 'lugar'|'pista' }} [opc] @returns {Nodo} */
export function construirArbol(lugares, { soloTips = false, estado } = {}) {
  const ls = lugares.filter((l) => (!estado || l.estado === estado) && (!soloTips || l.tipo === 'tip'));
  const buenos = ls.filter((l) => !l.problemas.length), malos = ls.filter((l) => l.problemas.length);
  const hijos = [...agrupar(buenos, (l) => l.region)].sort(porTamano).map(([region, delaRegion]) => {
    const conProvincia = delaRegion.some((l) => l.provincia);
    if (!conProvincia) return nodo(region, region, delaRegion, porTipo(delaRegion));
    const provincias = [...agrupar(delaRegion, (l) => l.provincia ?? 'Sin provincia')].sort(porTamano);
    return nodo(region, region, delaRegion, provincias.map(([p, ps]) => nodo(p, p, ps, porTipo(ps))));
  });
  if (malos.length) hijos.push(nodo('revisar', 'Para revisar', malos));
  return nodo('', 'Lugares', ls, hijos);
}

/** Nodo al que lleva un camino de claves desde la raiz, o null si no existe. @param {Nodo} arbol @param {string[]} camino */
export function nodoEn(arbol, camino) {
  let n = arbol;
  for (const c of camino) { n = n.hijos.find((h) => h.clave === c); if (!n) return null; }
  return n;
}

/** Migas de pan: una por nivel, cada una con el camino que lleva a ella (un toque). @param {Nodo} arbol @param {string[]} camino */
export function migas(arbol, camino) {
  return [[], ...camino.map((_, i) => camino.slice(0, i + 1))].map((c) => {
    const n = nodoEn(arbol, c);
    if (!n) throw new Error(`Camino inexistente: ${camino.join('/')}`);
    return { etiqueta: n.etiqueta, camino: c };
  });
}

/** Cuantos toques hacen falta, como maximo, para llegar a una lista de lugares desde la entrada «Lugares». @param {Nodo} arbol */
export function toquesMaximos(arbol, d = 0) {
  return arbol.hijos.length ? Math.max(...arbol.hijos.map((h) => toquesMaximos(h, d + 1))) : d;
}
