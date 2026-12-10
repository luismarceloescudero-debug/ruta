// Reglas del cielo de la portada. Funciones puras: reciben {hora, clima} y devuelven que mostrar.
// Cuando haya clima en vivo (servicio externo, pendiente de ficha del dueño), solo tiene que llamar a estas mismas funciones.

export const CLIMAS = [
  { id: 'despejado', nombre: 'Despejado', icono: '☀' },
  { id: 'nublado', nombre: 'Nublado', icono: '☁' },
  { id: 'lluvia', nombre: 'Lluvia', icono: '🌧' },
  { id: 'tormenta', nombre: 'Tormenta', icono: '⛈' },
];

/** @param {number} hora 0 <= hora < 24 (puede tener decimales) @returns {'amanecer' | 'dia' | 'atardecer' | 'noche'} */
export function faseDelDia(hora) {
  if (hora >= 5 && hora < 7.5) return 'amanecer';
  if (hora >= 7.5 && hora < 18) return 'dia';
  if (hora >= 18 && hora < 20.5) return 'atardecer';
  return 'noche';
}

/**
 * Posicion del sol (6 a 18 h) o de la luna (18 a 6 h) en un cielo de 1000 x 400. Sale por la izquierda, sube y se pone a la derecha.
 * @param {number} hora @returns {{ astro: 'sol' | 'luna', x: number, y: number }}
 */
export function posicionAstro(hora) {
  const dia = hora >= 6 && hora < 18;
  const t = dia ? (hora - 6) / 12 : ((hora - 18 + 24) % 24) / 12; // 0 a 1 a lo largo del arco
  return { astro: dia ? 'sol' : 'luna', x: Math.round(260 + t * 480), y: Math.round(330 - Math.sin(Math.PI * t) * 210) };
}

/** Hora actual del equipo como numero con decimales. @param {Date} [fecha] */
export const horaActual = (fecha = new Date()) => fecha.getHours() + fecha.getMinutes() / 60;
