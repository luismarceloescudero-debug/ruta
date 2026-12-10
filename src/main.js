// RUTA: portada, formulario y 3 presupuestos. Este archivo solo junta las piezas.
import { h } from './ui.js';
import { aplanar } from './geo.js';
import { armar } from './presupuesto.js';
import { TEXTO_ERROR } from './ui.js';
import { crearPortada } from './portada.js';
import { crearFormulario } from './formulario.js';
import { crearResultados } from './resultados.js';
import { crearLugares } from './lugares.js';
import { temaInicial, aplicarTema } from './tema.js';

const json = (n) => fetch(`./datos/${n}.json`).then((r) => { if (!r.ok) throw new Error(`No se pudo leer ${n}`); return r.json(); });

aplicarTema(temaInicial());

function botonTema() {
  const b = h('button', { type: 'button', class: 'tema', onClick: () => { aplicarTema(document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro', true); pintarBoton(); } });
  const pintarBoton = () => { const osc = document.documentElement.dataset.tema === 'oscuro'; b.textContent = osc ? '☀ Claro' : '☾ Oscuro'; b.setAttribute('aria-label', osc ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'); };
  pintarBoton();
  return b;
}

Promise.all([json('lugares'), json('cotizaciones'), json('ipc'), json('catalogo'), json('feriados')]).then(([datos, cotizaciones, ipc, catalogo, fer]) => {
  const lugares = aplanar(datos);
  const resultados = crearResultados({ cotizaciones });
  const error = h('p', { class: 'error', role: 'alert' });
  const formulario = crearFormulario({
    datos, lugares,
    alArmar: ({ entrada, origen, destino, desde }) => {
      const res = armar({ ...entrada, ipc, feriados: { anios: fer.anios, fechas: fer.feriados.map((f) => f.fecha) } }, lugares);
      error.textContent = 'error' in res ? `No se puede armar: ${TEXTO_ERROR[res.error] ?? res.error}.` : '';
      if ('ok' in res) resultados.mostrar(res.ok, { entrada, origen, destino, desde });
    },
  });
  const irAlFormulario = () => { formulario.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); formulario.querySelector('input')?.focus({ preventScroll: true }); };
  const lugaresVista = crearLugares({ demo: catalogo });
  const vista = (v) => { document.body.dataset.vista = v; botones.forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === v))); window.scrollTo(0, 0); };
  const botones = [['armar', 'Armar'], ['lugares', 'Lugares']].map(([id, texto]) => [id, h('button', { type: 'button', class: 'ir', onClick: () => vista(id) }, texto)]);
  vista('armar');
  document.getElementById('raiz').replaceChildren(
    h('header', { class: 'barra' }, h('span', { class: 'logo' }, 'RUTA'), h('div', { class: 'acciones' }, ...botones.map(([, b]) => b), botonTema())),
    h('main', null, crearPortada({ alIrAlFormulario: irAlFormulario }), h('div', { class: 'cuerpo cuerpo-armar' }, formulario, error, resultados.el), lugaresVista.el),
    h('footer', { class: 'pie' }, 'RUTA · presupuestos de escapadas por ruta · datos de demostración'));
}).catch((err) => { const r = document.getElementById('raiz'); r.textContent = `No se pudo iniciar: ${err.message}`; r.className = 'error'; });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Sin service worker: la app sigue andando con red', e));
