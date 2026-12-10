// Estado de una cotizacion frente a hoy. `hoy` entra como argumento: la funcion no lee el reloj.
import { fechaValida } from './tarifas.js';

/** Dias de antiguedad a partir de los cuales se avisa. */
export const MAX_DIAS = 3;

/** @param {{ fecha?: unknown } | undefined} c @param {unknown} hoy @returns {'vigente' | 'vencida' | 'ilegible'} */
export function estadoCotizacion(c, hoy) {
  const f = c?.fecha;
  if (!fechaValida(f) || !fechaValida(hoy)) return 'ilegible';
  const dias = Math.round((Date.parse(`${hoy}T00:00:00Z`) - Date.parse(`${f}T00:00:00Z`)) / 86_400_000);
  return dias > MAX_DIAS ? 'vencida' : 'vigente';
}
