// Lo que el dueño carga a mano en Lugares: un archivo, pistas sueltas y el paso de pista a lugar. Se guarda solo en su equipo
// (localStorage), funciona sin red y nunca borra nada en silencio: lo que no se entiende se muestra como error.
import { h } from './ui.js';
import { TIPOS, REGIONES, NIVELES, promover, leerEnlace } from './catalogo.js';

const K = { archivo: 'ruta.catalogo.v1', pistas: 'ruta.pistas.v1', promovidos: 'ruta.promovidos.v1' };
export const MAX_BYTES = 2_000_000;
export const ERRORES = {
  nombre_vacio: 'Ponele un nombre al lugar.', enlace_invalido: 'Ese enlace no sirve: tiene que empezar con https:// y no llevar usuario ni clave.',
};

/** Guardado en el equipo. Si no hay almacenamiento o esta lleno, devuelve false y el que llama lo dice en pantalla. @param {Storage | null} almacen */
export function crearGuardado(almacen) {
  const leer = (k) => { try { return almacen?.getItem(k) ?? null; } catch { return null; } };
  const poner = (k, v) => { try { if (v === null) almacen?.removeItem(k); else almacen?.setItem(k, v); return !!almacen; } catch { return false; } };
  const json = (k, vacio) => { try { return JSON.parse(leer(k) ?? 'null') ?? vacio; } catch { return vacio; } };
  return {
    archivo: () => leer(K.archivo), guardarArchivo: (t) => poner(K.archivo, t), borrarArchivo: () => poner(K.archivo, null),
    pistas: () => { const v = json(K.pistas, []); return Array.isArray(v) ? v : []; }, guardarPistas: (l) => poner(K.pistas, JSON.stringify(l)),
    promovidos: () => { const v = json(K.promovidos, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }, guardarPromovidos: (o) => poner(K.promovidos, JSON.stringify(o)),
  };
}

/** Prefijo corto y estable de un archivo (su contenido): asi los ids de un archivo no se pisan con los de otro ni con la demostracion. @param {string} t */
export function claveDe(t) {
  let x = 5381;
  for (let i = 0; i < t.length; i++) x = ((x * 33) ^ t.charCodeAt(i)) >>> 0;
  return `f${x.toString(36)}`;
}

/** Un archivo de lugares ya leido como texto: lista cruda (forma de ruta-2027) u objeto {fuente, nivel, lugares}. Devuelve datos o un error legible.
 * @param {string} texto @param {string} nombre */
export function leerArchivo(texto, nombre) {
  let json;
  try { json = JSON.parse(texto); } catch { return { error: 'El archivo no es un JSON válido.' }; }
  const conMeta = json && !Array.isArray(json) && typeof json === 'object';
  const lista = conMeta ? json.lugares : json;
  if (!Array.isArray(lista)) return { error: 'No encontré una lista de lugares (esperaba una lista, o un objeto con «lugares»).' };
  const nivel = conMeta && json.nivel ? json.nivel : 'manual';
  if (!NIVELES.includes(nivel)) return { error: `El nivel de certeza «${nivel}» no es conocido (${NIVELES.join(', ')}).` };
  return { lista, fuente: conMeta && json.fuente ? String(json.fuente) : `archivo ${nombre}`, nivel, clave: claveDe(texto) };
}

/** Aplica los pasos de «pista a lugar» guardados; los de ids que ya no estan se conservan sin aplicar. @param {import('./catalogo.js').LugarCatalogo[]} lugares @param {Record<string, any>} promovidos */
export function aplicarPromovidos(lugares, promovidos) {
  return lugares.map((l) => { const p = promovidos[l.id]; const r = p && l.estado === 'pista' ? promover(l, p) : null; return r && 'ok' in r ? r.ok : l; });
}

const campo = (id, texto, control) => h('div', { class: 'campo' }, h('label', { for: id }, texto), control);
const opciones = (lista) => lista.map(([v, t]) => h('option', { value: v }, t));

/** Formulario para agregar una pista a mano. @param {{ alGuardar: (r: Record<string, string>) => string }} o alGuardar devuelve un error o '' */
export function formAgregar({ alGuardar }) {
  const enlace = h('input', { id: 'p-enlace', type: 'text', inputmode: 'url', autocomplete: 'off', placeholder: 'https://… (reel, video, reseña, web)' });
  const nota = h('input', { id: 'p-nota', type: 'text', autocomplete: 'off', placeholder: 'Qué dicen / qué querés ver' });
  const tipo = h('select', { id: 'p-tipo' }, opciones(Object.entries(TIPOS)));
  const region = h('select', { id: 'p-region' }, opciones(REGIONES.map((r) => [r, r])));
  const precio = h('input', { id: 'p-precio', type: 'text', autocomplete: 'off', placeholder: 'Ej.: $25.000 por persona' });
  const error = h('p', { class: 'error', role: 'alert' });
  const guardar = h('button', { type: 'button', class: 'cta', onClick: () => {
    const r = { enlace: enlace.value.trim(), nota: nota.value.trim(), tipo: tipo.value, region: region.value, precio: precio.value.trim() };
    error.textContent = !r.enlace && !r.nota ? 'Poné al menos un enlace o una nota.' : r.enlace && !leerEnlace(r.enlace) ? ERRORES.enlace_invalido : alGuardar(r);
  } }, 'Guardar pista');
  return h('details', { class: 'tarjeta cargar' }, h('summary', null, 'Agregar una pista a mano'),
    h('p', { class: 'ayuda' }, 'Un enlace de un reel, un video o una reseña, o solo una nota. Queda en «Para investigar» hasta que la verifiques.'),
    campo('p-enlace', 'Enlace', enlace), campo('p-nota', 'Nota', nota), campo('p-tipo', 'Tipo', tipo), campo('p-region', 'Región', region), campo('p-precio', 'Precio que dice la fuente', precio), error, guardar);
}

/** «Ya lo investigué»: pide nombre y, si hay, el enlace oficial. @param {{ lugar: import('./catalogo.js').LugarCatalogo, alPromover: (d: { nombre: string, enlaces: string[] }) => string }} o */
export function formPromover({ lugar, alPromover }) {
  const nombre = h('input', { id: `n-${lugar.id}`, type: 'text', autocomplete: 'off', placeholder: 'Nombre del lugar' });
  const oficial = h('input', { id: `o-${lugar.id}`, type: 'text', inputmode: 'url', autocomplete: 'off', placeholder: 'https://… (web oficial, opcional)' });
  const error = h('p', { class: 'error', role: 'alert' });
  const paso = h('button', { type: 'button', class: 'cta', onClick: () => { error.textContent = alPromover({ nombre: nombre.value, enlaces: oficial.value.trim() ? [oficial.value.trim()] : [] }); } }, 'Pasar a Lugares');
  return h('details', { class: 'investigue' }, h('summary', null, 'Ya lo investigué'), campo(`n-${lugar.id}`, 'Nombre', nombre), campo(`o-${lugar.id}`, 'Enlace oficial', oficial), error, paso);
}
