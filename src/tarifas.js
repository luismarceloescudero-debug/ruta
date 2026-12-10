// Datos de tarifa de la fase 1: vehiculos con consumo, temporadas y meses hasta la salida.
// TODO LO DE ESTE ARCHIVO ES SUPUESTO (consumos y temporadas sin fuente verificada; ver docs/fichas.md). Funciones puras.
import { sumarDias } from './enlaces.js';

/** Fecha a la que estan puestos los precios de presupuesto.js (AAAA-MM-DD). Si el viaje sale despues, se suma inflacion. */
export const FECHA_TARIFAS = '2026-12-10';
/** Hasta cuantos meses despues de FECHA_TARIFAS se proyecta; mas lejos es error, no una cuenta sin base. */
export const MAX_MESES = 24;

/** dl100 = decilitros cada 100 km (65 = 6,5 L/100 km): entero, sin decimales flotantes.
 * @typedef {{ id: string, nombre: string, dl100: number, combustible: 'nafta' | 'gasoil' }} Vehiculo */
/** @type {Vehiculo[]} */
export const VEHICULOS = [
  { id: 'chico', nombre: 'Auto chico (6,5 L cada 100 km)', dl100: 65, combustible: 'nafta' },
  { id: 'mediano', nombre: 'Auto mediano (9 L cada 100 km)', dl100: 90, combustible: 'nafta' },
  { id: 'suv', nombre: 'SUV (11 L cada 100 km)', dl100: 110, combustible: 'nafta' },
  { id: 'camioneta', nombre: 'Camioneta nafta (13 L cada 100 km)', dl100: 130, combustible: 'nafta' },
  { id: 'diesel', nombre: 'Camioneta diésel (10 L cada 100 km)', dl100: 100, combustible: 'gasoil' },
];
export const VEHICULO_DEFECTO = 'mediano';

/** Multiplicador del alojamiento por temporada, en milesimos. */
export const PERMIL = { alta: 1300, media: 1000, baja: 850 };

/** @param {unknown} f @returns {f is string} AAAA-MM-DD que existe en el calendario (rechaza 30 de febrero). */
export function fechaValida(f) {
  const t = typeof f === 'string' ? /^(20\d\d)-(\d\d)-(\d\d)$/.exec(f) : null;
  if (!t) return false;
  const d = new Date(Date.UTC(Number(t[1]), Number(t[2]) - 1, Number(t[3])));
  return d.toISOString().slice(0, 10) === f;
}

/** Temporada de UNA noche: alta (15/12-28/2, 13/7-31/7), baja (1/5-30/6, 1/9-15/11), media el resto. @param {string} f @returns {'alta'|'media'|'baja'} */
export function temporadaDe(f) {
  const md = Number(f.slice(5, 7)) * 100 + Number(f.slice(8, 10));
  if (md >= 1215 || md <= 229 || (md >= 713 && md <= 731)) return 'alta';
  if ((md >= 501 && md <= 630) || (md >= 901 && md <= 1115)) return 'baja';
  return 'media';
}

/** Cuenta noche por noche (la noche i es la del dia desde + i) y suma los milesimos. `larga(dia)` dice si esa noche es de fin de
 * semana largo (feriados, Semana Santa) y entonces es alta; sin ella, da lo mismo que la fase 1.
 * @param {string} desde @param {number} noches @param {(d: string) => boolean} [larga] */
export function estadia(desde, noches, larga) {
  const r = { alta: 0, media: 0, baja: 0, permil: 0 };
  for (let i = 0; i < noches; i++) { const d = sumarDias(desde, i); const t = larga?.(d) ? 'alta' : temporadaDe(d); r[t]++; r.permil += PERMIL[t]; }
  return r;
}

/** Meses entre el mes de FECHA_TARIFAS y el de la salida; una fecha pasada no achica nada (da 0). @param {string} desde */
export function mesesHasta(desde) {
  const m = (/** @type {string} */ f) => Number(f.slice(0, 4)) * 12 + Number(f.slice(5, 7));
  return Math.max(0, m(desde) - m(FECHA_TARIFAS));
}
