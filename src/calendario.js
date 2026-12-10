// Calendario de rango (salida y regreso). Teclado y toque: cada dia es un boton de 44 px. Fechas como texto AAAA-MM-DD, siempre en UTC.
import { h } from './ui.js';
import { sumarDias } from './enlaces.js';

const MESES = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const DIA_LARGO = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const SEMANA = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** @param {string} f AAAA-MM-DD @returns {Date} */
const fecha = (f) => new Date(`${f}T00:00:00Z`);
/** Cantidad de noches entre dos fechas AAAA-MM-DD. @param {string} a @param {string} b */
export const nochesEntre = (a, b) => Math.round((fecha(b).getTime() - fecha(a).getTime()) / 86_400_000);
/** Hoy segun el reloj del equipo, como AAAA-MM-DD. */
export const hoyISO = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10); };

/** @param {{ desde: string, hasta: string, min: string, alCambiar: (v: { desde: string, hasta: string, noches: number }) => void }} o */
export function crearCalendario(o) {
  const est = { desde: o.desde, hasta: o.hasta, vista: o.desde.slice(0, 7) + '-01' };
  const raiz = h('div', { class: 'calendario' });
  const resumen = h('p', { class: 'cal-resumen', 'aria-live': 'polite' });

  function mover(meses) { const d = fecha(est.vista); d.setUTCMonth(d.getUTCMonth() + meses); est.vista = d.toISOString().slice(0, 10); pintar(); }

  function elegir(dia) {
    if (!est.desde || est.hasta || dia <= est.desde) { est.desde = dia; est.hasta = ''; } else est.hasta = dia;
    if (est.desde && est.hasta) o.alCambiar({ desde: est.desde, hasta: est.hasta, noches: nochesEntre(est.desde, est.hasta) });
    pintar();
  }

  function pintar() {
    const primero = fecha(est.vista);
    const hueco = (primero.getUTCDay() + 6) % 7; // lunes primero
    const diasMes = new Date(Date.UTC(primero.getUTCFullYear(), primero.getUTCMonth() + 1, 0)).getUTCDate();
    const celdas = Array.from({ length: hueco }, () => h('span', { class: 'cal-vacio' }));
    for (let n = 1; n <= diasMes; n++) {
      const dia = sumarDias(est.vista, n - 1);
      const antes = dia < o.min, esDesde = dia === est.desde, esHasta = dia === est.hasta;
      const dentro = est.desde && est.hasta && dia > est.desde && dia < est.hasta;
      celdas.push(h('button', {
        type: 'button', class: `cal-dia${esDesde ? ' desde' : ''}${esHasta ? ' hasta' : ''}${dentro ? ' dentro' : ''}`,
        disabled: antes, 'aria-pressed': String(esDesde || esHasta), 'aria-label': DIA_LARGO.format(fecha(dia)), onClick: () => elegir(dia),
      }, String(n)));
    }
    const noches = est.desde && est.hasta ? nochesEntre(est.desde, est.hasta) : 0;
    resumen.textContent = !est.desde ? 'Elegí el día de salida.' : !est.hasta
      ? `Salida ${DIA_LARGO.format(fecha(est.desde))}. Ahora elegí el regreso.`
      : `Salida ${DIA_LARGO.format(fecha(est.desde))} · Regreso ${DIA_LARGO.format(fecha(est.hasta))} · ${noches} ${noches === 1 ? 'noche' : 'noches'}`;
    raiz.replaceChildren(
      h('div', { class: 'cal-cabecera' },
        h('button', { type: 'button', class: 'cal-nav', 'aria-label': 'Mes anterior', onClick: () => mover(-1) }, '‹'),
        h('strong', { class: 'cal-mes' }, MESES.format(primero)),
        h('button', { type: 'button', class: 'cal-nav', 'aria-label': 'Mes siguiente', onClick: () => mover(1) }, '›')),
      h('div', { class: 'cal-semana', 'aria-hidden': 'true' }, SEMANA.map((s) => h('span', null, s))),
      h('div', { class: 'cal-grilla' }, celdas),
      resumen);
  }
  pintar();
  return { el: raiz, valor: () => ({ desde: est.desde, hasta: est.hasta, noches: est.desde && est.hasta ? nochesEntre(est.desde, est.hasta) : 0 }) };
}
