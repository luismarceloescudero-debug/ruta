// Ayudantes de interfaz: crear elementos, formatear plata y textos de error. Sin estilos en linea (la CSP del Worker no los deja).
import { aMoneda } from './nucleo.js';

/** @param {string} tag @param {Record<string, any> | null} [props] @param {...any} hijos @returns {HTMLElement} */
export function h(tag, props, ...hijos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const c of hijos.flat()) el.append(c);
  return el;
}

export const FMT = {
  ARS: new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }),
  USD: new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }),
  CLP: new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }),
};

export const TEXTO_ERROR = {
  moneda_desconocida: 'dato sin moneda conocida', cotizacion_faltante: 'falta la cotización',
  cotizacion_invalida: 'la cotización no es válida', centavos_invalidos: 'un importe no es válido',
  rubro_origen_desconocido: 'un rubro u origen no es conocido',
  lugar_desconocido: 'elegí un origen y un destino de la lista', mismo_lugar: 'el origen y el destino son el mismo lugar',
  personas_invalidas: 'las personas tienen que ser entre 1 y 20', noches_invalidas: 'las noches tienen que ser entre 1 y 60',
  horas_invalidas: 'las horas de manejo tienen que ser entre 1 y 12', presupuesto_invalido: 'el presupuesto no es un número válido',
  vehiculo_desconocido: 'elegí un vehículo de la lista', fecha_invalida: 'la fecha de salida no es válida',
  fecha_fuera_de_rango: 'la salida tiene que ser dentro de los próximos 24 meses', ipc_faltante: 'falta el dato de inflación',
  ipc_invalido: 'el dato de inflación no es válido', feriados_invalidos: 'la lista de feriados no es válida', rango_invalido: 'el rango de precios no es válido',
};

/** Muestra centavos de pesos en la moneda pedida; si falta la cotizacion lo dice, nunca inventa un numero. */
export function mostrar(centavos, mon, cot) {
  const x = aMoneda(centavos, 'ARS', mon, cot);
  return 'ok' in x ? FMT[/** @type {'ARS'|'USD'|'CLP'} */ (mon)].format(x.ok / 100) : `— (${TEXTO_ERROR[x.error]})`;
}

/** @param {number} n @param {string} uno @param {string} otros */
export const plural = (n, uno, otros) => `${n.toLocaleString('es-AR')} ${n === 1 ? uno : otros}`;

/** Nombre para mostrar y buscar: sin el parentesis, salvo en «Region Metropolitana (Santiago)», donde sirve mas la ciudad. @param {string} n */
export function nombreCorto(n) {
  const m = /^(.*?)\s*\((.*)\)$/.exec(n);
  return !m ? n : /^Regi[oó]n/.test(m[1]) ? m[2] : m[1];
}
