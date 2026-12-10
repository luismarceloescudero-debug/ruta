// Resultados: 3 tarjetas (Economico, Medio, Confort) con total, rango, desglose, si entra en el presupuesto y enlace para reservar; mapa de la ruta.
import { h, mostrar, plural, nombreCorto } from './ui.js';
import { urlBooking } from './enlaces.js';
import { montarMapa } from './mapa.js';
import { hoyISO } from './calendario.js';
import { estadoCotizacion } from './cotizacion.js';
import { FECHA_TARIFAS } from './tarifas.js';

const MONEDAS = ['ARS', 'USD', 'CLP'];

/** Vehiculo, temporada e inflacion de este calculo, en una linea. @param {any} res */
function detalle(res) {
  const t = res.temporada, i = res.inflacion;
  const temporada = t ? `Temporada de las noches en destino: ${t.alta} alta, ${t.media} media, ${t.baja} baja.` : 'Sin fecha: temporada media.';
  const inflacion = i ? `Inflación esperada: ${i.meses} ${i.meses === 1 ? 'mes' : 'meses'} al ${i.mensual.replace('.', ',')} % mensual.` : 'Sin inflación esperada (salida en el mes de los precios).';
  const f = res.feriados;
  const largas = !f ? '' : f.nochesLargas > 0 ? ` ${plural(f.nochesLargas, 'noche', 'noches')} de fin de semana largo o Semana Santa (alta).` : '';
  const aviso = f && f.sinDato.length ? ` Sin lista de feriados para ${f.sinDato.join(' y ')}: solo cuenta Semana Santa.` : '';
  return `${res.vehiculo.nombre} · ${plural(res.litros, 'litro', 'litros')} ida y vuelta · ${temporada}${largas}${aviso} ${inflacion}`;
}

/** @param {{ cotizaciones: any }} o */
export function crearResultados({ cotizaciones }) {
  const raiz = h('section', { class: 'resultados', id: 'resultados', 'aria-live': 'polite', tabindex: '-1' });
  let ultimo = null, mon = 'ARS';

  function tarjeta(p, ctx, i) {
    const m = (c) => mostrar(c, mon, cotizaciones);
    const reservar = urlBooking(`${nombreCorto(ctx.destino.nombre)}, ${ctx.destino.paisNombre}`, ctx.desde, ctx.entrada.noches, ctx.entrada.personas);
    const prob = p.probEntra === null ? '' : ` · ${p.probEntra} % de probabilidad de entrar`;
    const estado = p.entra === null ? null
      : p.entra ? h('p', { class: 'estado entra', 'data-testid': `estado-${p.id}` }, `✔ Entra con el valor probable (te sobran ${m(p.diferencia)})${prob}`)
        : h('p', { class: 'estado no-entra', 'data-testid': `estado-${p.id}` }, `✖ Te pasás por ${m(-p.diferencia)}${prob}`);
    const card = h('article', { class: `opcion ${p.id}`, 'data-id': p.id },
      h('header', null, h('span', { class: 'insignia' }, p.nombre), h('span', { class: 'ranking', 'aria-hidden': 'true' }, ['$', '$$', '$$$'][i])),
      h('div', { class: 'total', 'data-testid': `total-${p.id}` }, m(p.total)),
      h('div', { class: 'rango', 'data-testid': `rango-${p.id}` }, `Entre ${m(p.rango.min)} y ${m(p.rango.max)}`),
      estado ?? '',
      h('details', { class: 'desglose' }, h('summary', null, 'Ver el desglose'),
        h('table', null, h('tbody', null, p.filas.map((f) => h('tr', null, h('td', null, f.nombre, h('div', { class: 'origen' }, `${f.rubro} · ${f.origen}`)), h('td', { class: 'num' }, m(f.centavos))))))),
      reservar ? h('a', { class: 'reservar', href: reservar, target: '_blank', rel: 'noopener noreferrer' }, 'Reservar alojamiento') : h('p', { class: 'error' }, 'Enlace de reserva no válido.'));
    card.style.setProperty('--i', String(i));
    return card;
  }

  function pintar() {
    const { ctx, res } = ultimo;
    const cot = mon === 'ARS' ? null : cotizaciones[mon];
    const mapaEl = h('div', { id: 'mapa', role: 'img', 'aria-label': `Mapa de la ruta de ${ctx.origen.nombre} a ${ctx.destino.nombre}` });
    raiz.replaceChildren(
      h('h2', null, 'Tus 3 presupuestos'),
      h('p', { class: 'resumen' }, `${nombreCorto(ctx.origen.nombre)} → ${nombreCorto(ctx.destino.nombre)} · ${plural(res.km, 'km', 'km')} estimados por ruta · ${plural(res.horasIda, 'hora', 'horas')} de manejo de ida · `,
        h('strong', null, plural(res.nochesPaso, 'noche de paso', 'noches de paso')), ` · ${plural(ctx.entrada.noches, 'noche', 'noches')} en destino · ${plural(ctx.entrada.personas, 'persona', 'personas')}`),
      h('p', { class: 'resumen' }, detalle(res)),
      h('div', { class: 'monedas', role: 'group', 'aria-label': 'Moneda' }, MONEDAS.map((k) => h('button', { type: 'button', 'aria-pressed': String(k === mon), onClick: () => { mon = k; pintar(); } }, k))),
      cot ? h('p', { class: 'nota' }, `Cotización ${mon}: ${cot.valor} pesos, del ${cot.fecha} (${cot.fuente}).`) : '',
      cot && estadoCotizacion(cot, hoyISO()) !== 'vigente' ? h('p', { class: 'aviso', role: 'status' }, '⚠ Esta cotización es vieja o no se puede leer: el valor en esa moneda puede haber cambiado.') : '',
      h('div', { class: 'opciones' }, res.propuestas.map((p, i) => tarjeta(p, ctx, i))),
      h('p', { class: 'nota' }, `Los precios son supuestos de demostración, puestos al ${FECHA_TARIFAS.split('-').reverse().join('/')} (kilómetros en línea recta × 1,3). El rango muestra cuánto pueden variar; la probabilidad supone que el total se reparte entre el mínimo y el máximo con más peso en el valor probable.`),
      h('section', { class: 'mapa-caja' }, mapaEl,
        h('p', { class: 'nota leyenda' }, h('span', { class: 'punto verde' }), 'Salida ', h('span', { class: 'punto rojo' }), 'Destino ', h('span', { class: 'punto ambar' }), 'Noches de paso · Trazado estimado en línea recta: todavía sin calles.')));
    montarMapa(mapaEl, { origen: ctx.origen, destino: ctx.destino, paradasTramos: res.nochesPaso / 2 + 1 });
  }

  return {
    el: raiz,
    /** @param {any} res @param {any} ctx */
    mostrar(res, ctx) { ultimo = { res, ctx }; pintar(); raiz.focus({ preventScroll: true }); raiz.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); },
  };
}
