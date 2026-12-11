// Pantalla «Lugares»: dos pestañas (Lugares con nombre / Para investigar), niveles (donde -> provincia si hay -> tipo), migas de pan
// y Tips como filtro. Todo se arma con textContent (nada de innerHTML) y sin estilos en linea (la CSP del Worker no deja).
import { h, FMT, plural } from './ui.js';
import { safeUrl } from './enlaces.js';
import { importar, construirArbol, nodoEn, migas, TIPOS } from './catalogo.js';
import { crearGuardado, leerArchivo, aplicarPromovidos, formAgregar, formPromover, ERRORES, MAX_BYTES } from './lugares-edicion.js';

const NIVEL_TEXTO = {
  supuesto: 'Supuesto (inventado)', reel: 'Dicho en un reel, sin verificar', manual: 'Cargado a mano',
  publicado: 'Publicado por el lugar', confirmado: 'Confirmado con el lugar',
};
const PROBLEMA_TEXTO = { tipo_desconocido: 'tipo desconocido', region_desconocida: 'región desconocida', enlace_invalido: 'enlace que no sirve' };
const FUENTE_TEXTO = { instagram: 'Instagram', youtube: 'YouTube' };

/** Precio listo para leer: importes con su moneda, o el motivo visible de por que no hay. @param {import('./catalogo.js').Precio} p */
export function textoPrecio(p) {
  if (p.estado === 'sin_precio') return 'Sin precio cargado';
  if (p.estado === 'no_entendido') return `Sin importe legible: «${p.texto}»`;
  return p.importes.map((i) => `${i.desde ? 'desde ' : ''}${FMT[i.moneda].format(i.centavos / 100)}`).join(' · ');
}

/** @param {{ demo: { fuente: string, nivel: string, lugares: any[] }, almacen?: Storage | null }} o */
export function crearLugares({ demo, almacen = globalThis.localStorage ?? null }) {
  const guardado = crearGuardado(almacen);
  let origen = { ...demo, clave: 'demo' }, resumen = null, error = '', soloTips = false, camino = [], pestana = null, lugares = [];
  const manuales = guardado.pistas(), promovidos = guardado.promovidos();
  const texto = guardado.archivo();
  if (texto) {
    const r = leerArchivo(texto, 'guardado');
    if ('error' in r) error = `Lo guardado en este equipo no se pudo leer: ${r.error}`;
    else origen = { fuente: r.fuente, nivel: r.nivel, lugares: r.lista, clave: r.clave };
  }

  function cargar() {
    try {
      const base = importar(origen.lugares, { fuente: origen.fuente, nivel: origen.nivel, prefijo: origen.clave });
      const mios = importar(manuales, { fuente: 'cargada a mano', nivel: 'manual', prefijo: 'm' });
      resumen = base; lugares = aplicarPromovidos([...base.lugares, ...mios.lugares], promovidos);
    } catch (e) { lugares = []; resumen = null; error = e.message; }
    const hay = (e) => lugares.some((l) => l.estado === e);
    if (pestana === null) pestana = hay('lugar') ? 'lugar' : 'pista';
  }
  cargar();

  const raiz = h('section', { class: 'vista-lugares', id: 'lugares', 'aria-label': 'Lugares', tabindex: '-1' });
  const ir = (c) => { camino = c; pintar(); raiz.focus({ preventScroll: true }); };
  const avisarSiNoGuardo = (ok) => { error = ok ? '' : 'Quedó en pantalla, pero este equipo no me dejó guardarlo para la próxima vez.'; };

  const escalon = (el, i) => { el.style.setProperty('--i', String(i)); return el; };
  const caja = (n, i) => escalon(h('button', { type: 'button', class: 'nivel', ...(n.clave in TIPOS ? { 'data-tipo': n.clave } : {}), onClick: () => ir([...camino, n.clave]) },
    h('span', { class: 'nivel-nombre' }, n.etiqueta), h('span', { class: 'nivel-n' }, plural(n.total, 'lugar', 'lugares'))), i);

  function enlaces(l) {
    return l.enlaces.length ? h('ul', { class: 'enlaces' }, l.enlaces.map((e) => {
      const destino = safeUrl(e.url, null);
      return h('li', null, destino ? h('a', { href: destino, target: '_blank', rel: 'noopener noreferrer' }, `${FUENTE_TEXTO[e.fuente] ?? e.host} ↗`) : h('span', { class: 'error' }, 'Enlace no válido'));
    })) : '';
  }

  const tarjeta = (l, i) => escalon(h('article', { class: `lugar${l.problemas.length ? ' revisar' : ''}`, 'data-nivel': l.nivel, 'data-estado': l.estado, ...(l.tipo in TIPOS ? { 'data-tipo': l.tipo } : {}) },
    h('span', { class: 'tipo' }, TIPOS[l.tipo] ?? (l.tipo || 'Sin tipo')),
    h('h3', null, l.nombre ?? (l.provincia ?? (l.region || 'Sin región'))),
    l.nombre ? h('p', { class: 'nota' }, l.provincia ?? (l.region || 'Sin región')) : '',
    h('p', { class: `precio ${l.precio.estado}` }, textoPrecio(l.precio)),
    l.precio.estado === 'ok' && l.precio.texto ? h('p', { class: 'nota' }, `Texto original: ${l.precio.texto}`) : '',
    l.nota ? h('p', { class: 'nota' }, `Nota: ${l.nota}`) : '',
    l.cuenta ? h('p', { class: 'nota' }, `Cuenta: ${l.cuenta}${l.colecciones?.length ? ` · Colección: ${l.colecciones.join(', ')}` : ''}`) : '',
    enlaces(l),
    l.enlacesRechazados?.length ? h('p', { class: 'error', role: 'alert' }, `Enlace que no sirve: ${l.enlacesRechazados.join(', ')}`) : '',
    l.problemas.length ? h('p', { class: 'error', role: 'alert' }, `Para revisar: ${l.problemas.map((p) => PROBLEMA_TEXTO[p] ?? p).join(', ')}.`) : '',
    h('p', { class: 'certeza' }, h('span', { class: 'sello', 'data-nivel': l.estado === 'pista' ? 'pista' : l.nivel }, l.estado === 'pista' ? 'Pista para investigar' : NIVEL_TEXTO[l.nivel] ?? l.nivel), ` · ${NIVEL_TEXTO[l.nivel] ?? l.nivel} · ${l.fuente}`),
    l.estado === 'pista' ? formPromover({ lugar: l, alPromover: (d) => {
      const nombre = String(d.nombre).trim();
      if (!nombre) return ERRORES.nombre_vacio;
      if (d.enlaces.some((e) => !safeUrl(e, null))) return ERRORES.enlace_invalido;
      promovidos[l.id] = { nombre, enlaces: d.enlaces }; avisarSiNoGuardo(guardado.guardarPromovidos(promovidos)); cargar(); pintar(); return '';
    } }) : ''), i);

  function cargador() {
    const entrada = h('input', { id: 'archivo-lugares', type: 'file', accept: '.json,application/json', class: 'archivo', 'aria-describedby': 'archivo-ayuda' });
    entrada.addEventListener('change', async () => {
      const f = entrada.files?.[0];
      if (!f) return;
      if (f.size > MAX_BYTES) { error = 'El archivo pesa más de 2 MB: no lo cargué.'; return pintar(); }
      const t = await f.text(), r = leerArchivo(t, f.name);
      if ('error' in r) { error = r.error; return pintar(); }
      origen = { fuente: r.fuente, nivel: r.nivel, lugares: r.lista, clave: r.clave }; camino = []; pestana = null;
      cargar(); avisarSiNoGuardo(guardado.guardarArchivo(t)); pintar();
    });
    const volver = h('button', { type: 'button', onClick: () => { guardado.borrarArchivo(); origen = { ...demo, clave: 'demo' }; error = ''; camino = []; pestana = null; cargar(); pintar(); } }, 'Volver a los de demostración');
    return h('details', { class: 'tarjeta cargar' }, h('summary', null, 'Cargar un archivo de lugares'),
      h('p', { class: 'ayuda', id: 'archivo-ayuda' }, 'Elegí un archivo .json con la forma de ruta-2027 (tipo, region, precio; opcional: nombre, enlace). Se guarda solo en este equipo y funciona sin internet.'),
      h('label', { for: 'archivo-lugares', class: 'cta' }, 'Elegir archivo'), entrada, origen.lugares === demo.lugares ? '' : volver);
  }

  function pintar() {
    const arbol = construirArbol(lugares, { soloTips, estado: pestana });
    const n = nodoEn(arbol, camino) ?? (camino = [], arbol);
    const cuenta = (e) => lugares.filter((l) => l.estado === e).length;
    const tabs = h('div', { class: 'pestanas', role: 'group', 'aria-label': 'Qué ver' }, [['lugar', 'Lugares'], ['pista', 'Para investigar']].map(([e, t]) =>
      h('button', { type: 'button', 'aria-pressed': String(pestana === e), onClick: () => { pestana = e; camino = []; pintar(); } }, `${t} (${cuenta(e)})`)));
    const nav = h('nav', { class: 'migas', 'aria-label': 'Dónde estás' }, h('ol', null, migas(arbol, camino).map((m, i, todas) => h('li', null,
      i === todas.length - 1 ? h('span', { 'aria-current': 'page' }, m.etiqueta) : h('button', { type: 'button', onClick: () => ir(m.camino) }, m.etiqueta)))));
    const totalTips = lugares.filter((l) => l.estado === pestana && l.tipo === 'tip').length;
    const tips = h('button', { type: 'button', class: 'filtro', 'aria-pressed': String(soloTips), onClick: () => { soloTips = !soloTips; pintar(); } }, `Solo Tips (${totalTips})`);
    const sello = h('p', { class: 'certeza' }, h('span', { class: 'sello', 'data-nivel': origen.nivel }, NIVEL_TEXTO[origen.nivel] ?? origen.nivel), ` · ${origen.fuente}`);
    const estado = resumen && resumen.entradas && origen.lugares !== demo.lugares ? h('p', { class: `resumen${resumen.descartados ? ' error' : ''}`, role: 'status' },
      `Importé ${resumen.lugares.length} de ${resumen.entradas}; ${resumen.descartados} descartados${resumen.avisos.length ? `: ${resumen.avisos.map((a) => `n.º ${a.posicion + 1} (${a.motivo})`).join('; ')}` : ''}.`) : '';
    const vacio = pestana === 'lugar' ? 'Todavía no hay lugares con nombre. Cuando investigues una pista, pasala a Lugares.' : 'No hay pistas. Agregá una o cargá un archivo.';
    raiz.replaceChildren(h('div', { class: 'cuerpo' },
      h('div', { class: 'tarjeta' }, h('h2', null, 'Lugares'), sello, estado, error ? h('p', { class: 'error', role: 'alert' }, error) : '', tabs, h('div', { class: 'herramientas' }, nav, tips)),
      h('div', { class: 'tarjeta' }, h('h3', { class: 'titulo-nivel' }, `${n.etiqueta} · ${plural(n.total, 'lugar', 'lugares')}${soloTips ? ' (solo Tips)' : ''}`),
        !n.total ? h('p', { class: 'nota' }, soloTips ? 'No hay Tips acá. Sacá el filtro para ver todo.' : vacio)
          : n.hijos.length ? h('div', { class: 'niveles' }, n.hijos.map(caja)) : h('div', { class: 'lista' }, n.lugares.map(tarjeta))),
      formAgregar({ alGuardar: (r) => { manuales.push(r); avisarSiNoGuardo(guardado.guardarPistas(manuales)); cargar(); pestana = 'pista'; soloTips = false; camino = []; pintar(); return ''; } }),
      cargador()));
  }
  pintar();
  return { el: raiz, ir };
}
