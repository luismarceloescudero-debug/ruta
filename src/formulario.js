// Formulario del viaje: origen, destino (pais > region > provincia), transporte, horas de manejo, personas, presupuesto y fechas.
import { h, TEXTO_ERROR } from './ui.js';
import { sumarDias } from './enlaces.js';
import { crearCalendario, hoyISO } from './calendario.js';
import { VEHICULOS, VEHICULO_DEFECTO } from './tarifas.js';

const etiqueta = (l) => `${l.nombre}, ${l.paisNombre}`;
const TRANSPORTES = [{ id: 'auto', nombre: 'Auto', icono: '🚗', activo: true }, { id: 'micro', nombre: 'Micro', icono: '🚌' }, { id: 'avion', nombre: 'Avión', icono: '✈' }];

/** @param {{ datos: any, lugares: import('./geo.js').Lugar[], alArmar: (x: any) => void }} o */
export function crearFormulario({ datos, lugares, alArmar }) {
  const campo = (id, texto, control, ayuda) => h('div', { class: 'campo' }, h('label', { for: id }, texto), control, ayuda ? h('p', { class: 'ayuda', id: `${id}-ayuda` }, ayuda) : '');

  const lista = h('datalist', { id: 'lista-lugares' }, lugares.map((l) => h('option', { value: etiqueta(l) })));
  const origen = h('input', { id: 'origen', type: 'text', list: 'lista-lugares', autocomplete: 'off', value: 'Ciudad de Buenos Aires, Argentina', placeholder: 'Escribí y elegí de la lista', 'aria-describedby': 'origen-ayuda' });

  const selPais = h('select', { id: 'dest-pais' }, datos.paises.map((p) => h('option', { value: p.id }, p.nombre)));
  const selRegion = h('select', { id: 'dest-region' });
  const selLugar = h('select', { id: 'dest-lugar' });
  const llenar = (sel, items, valor) => { sel.replaceChildren(...items.map((x) => h('option', { value: x.id }, x.nombre))); if (valor) sel.value = valor; };
  const pais = () => datos.paises.find((p) => p.id === selPais.value);
  const region = () => pais().regiones.find((r) => r.id === selRegion.value);
  selPais.addEventListener('change', () => { llenar(selRegion, pais().regiones); selRegion.dispatchEvent(new Event('change')); });
  selRegion.addEventListener('change', () => llenar(selLugar, region().lugares));
  selPais.value = 'ar'; llenar(selRegion, pais().regiones, 'ar-cuyo'); llenar(selLugar, region().lugares, 'ar-mendoza');

  const transporte = h('div', { class: 'chips', role: 'group', 'aria-label': 'Transporte' }, TRANSPORTES.map((t) =>
    h('button', { type: 'button', 'aria-pressed': String(!!t.activo), disabled: !t.activo, title: t.activo ? '' : 'Pronto' }, `${t.icono} ${t.nombre}`, t.activo ? '' : h('small', null, ' pronto'))));

  const selVehiculo = h('select', { id: 'vehiculo', 'aria-describedby': 'vehiculo-ayuda' }, VEHICULOS.map((v) => h('option', { value: v.id }, v.nombre)));
  selVehiculo.value = VEHICULO_DEFECTO;

  const horas = h('input', { id: 'horas', type: 'range', min: '1', max: '12', step: '1', value: '6', 'aria-describedby': 'horas-ayuda' });
  const horasValor = h('output', { for: 'horas', class: 'valor' }, '6 h');
  horas.addEventListener('input', () => { horasValor.textContent = `${horas.value} h`; });

  let personas = 2;
  const personasValor = h('output', { class: 'valor', 'aria-live': 'polite', id: 'personas' }, '2');
  const cambiar = (d) => { personas = Math.min(20, Math.max(1, personas + d)); personasValor.textContent = String(personas); };
  const stepper = h('div', { class: 'stepper' },
    h('button', { type: 'button', 'aria-label': 'Una persona menos', onClick: () => cambiar(-1) }, '−'), personasValor,
    h('button', { type: 'button', 'aria-label': 'Una persona más', onClick: () => cambiar(1) }, '+'));

  const presupuesto = h('input', { id: 'presupuesto', type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: 'Ej.: 900000', 'aria-describedby': 'presupuesto-ayuda' });

  const desde = sumarDias(hoyISO(), 30);
  const cal = crearCalendario({ desde, hasta: sumarDias(desde, 4), min: hoyISO(), alCambiar: () => {} });
  const error = h('p', { class: 'error', role: 'alert', id: 'form-error' });

  function enviar(ev) {
    ev.preventDefault();
    error.textContent = '';
    const o = lugares.find((l) => etiqueta(l).toLowerCase() === origen.value.trim().toLowerCase());
    const d = lugares.find((l) => l.id === selLugar.value);
    const f = cal.valor();
    const txt = presupuesto.value.replace(/[.\s$]/g, '');
    if (!o) { error.textContent = `Origen: ${TEXTO_ERROR.lugar_desconocido}.`; origen.focus(); return; }
    if (f.noches < 1) { error.textContent = 'Elegí el día de salida y el de regreso en el calendario.'; return; }
    if (txt !== '' && !/^\d{1,12}$/.test(txt)) { error.textContent = `Presupuesto: ${TEXTO_ERROR.presupuesto_invalido}.`; presupuesto.focus(); return; }
    alArmar({
      origen: o, destino: d, desde: f.desde, hasta: f.hasta,
      entrada: { origenId: o.id, destinoId: d.id, personas, noches: f.noches, horasManejo: Number(horas.value), presupuesto: txt === '' ? null : Number(txt) * 100, vehiculoId: selVehiculo.value, desde: f.desde },
    });
  }

  const el = h('form', { class: 'formulario tarjeta', id: 'formulario', novalidate: true, onSubmit: enviar },
    h('h2', null, 'Armá tu viaje'),
    lista,
    campo('origen', 'Origen', origen, 'Elegí de la lista: cada lugar usa su capital como punto de salida.'),
    h('fieldset', { class: 'destino' }, h('legend', null, 'Destino'), campo('dest-pais', 'País', selPais), campo('dest-region', 'Región', selRegion), campo('dest-lugar', 'Provincia / departamento', selLugar)),
    h('div', { class: 'campo' }, h('span', { class: 'etiqueta' }, 'Transporte'), transporte),
    campo('vehiculo', 'Vehículo', selVehiculo, 'Su consumo cambia cuánto combustible lleva el viaje. Son consumos típicos, no medidos.'),
    campo('horas', 'Horas de manejo antes de la primera parada', h('div', { class: 'fila-rango' }, horas, horasValor), 'Cada tanto de manejo hay una noche de paso en el camino. Más horas por día, menos noches de paso.'),
    h('div', { class: 'campo' }, h('label', { for: 'personas' }, 'Personas'), stepper),
    campo('presupuesto', 'Presupuesto (opcional, en pesos)', presupuesto, 'Si lo cargás, te decimos cuál de los 3 presupuestos entra.'),
    h('div', { class: 'campo' }, h('span', { class: 'etiqueta' }, 'Fechas'), cal.el),
    error,
    h('button', { type: 'submit', class: 'principal' }, 'Armar 3 presupuestos'));
  return el;
}
