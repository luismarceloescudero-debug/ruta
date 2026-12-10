// Feriados y Semana Santa. Funciones puras (no leen el reloj). Reglas en docs/specs/fase-1b-feriados.md.
import { sumarDias } from './enlaces.js';
import { fechaValida } from './tarifas.js';

/** Pascua gregoriana (Meeus/Jones/Butcher) como AAAA-MM-DD. @param {number} a anio */
export function pascua(a) {
  const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30;
  const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
  const j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7;
  const l = i - j, mes = 3 + Math.floor((l + 40) / 44), dia = l + 28 - 31 * Math.floor(mes / 4);
  return `${a}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

/** @param {number} a anio */
export function semanaSanta(a) {
  const p = pascua(a);
  return { jueves: sumarDias(p, -3), viernes: sumarDias(p, -2), pascua: p };
}

/** Conjunto de feriados de la lista (Semana Santa no hace falta: se calcula siempre). @param {string[]} fechas */
export const conjuntoFeriados = (fechas) => new Set(fechas);

/** Feriado de la lista, o Jueves o Viernes Santo calculados. @param {string} f @param {Set<string>} s */
function esFeriado(f, s) {
  if (s.has(f)) return true;
  const t = semanaSanta(Number(f.slice(0, 4)));
  return f === t.jueves || f === t.viernes;
}

/** @param {string} f @param {Set<string>} s */
const noLaborable = (f, s) => { const d = new Date(`${f}T00:00:00Z`).getUTCDay(); return d === 0 || d === 6 || esFeriado(f, s); };

/** La noche que empieza el dia `d` es de fin de semana largo si el dia siguiente esta en una racha de 3 o mas dias no laborables. @param {string} d @param {Set<string>} s */
export function nocheLarga(d, s) {
  const e = sumarDias(d, 1);
  if (!noLaborable(e, s)) return false;
  let n = 1;
  for (let x = sumarDias(e, -1); noLaborable(x, s) && n < 10; x = sumarDias(x, -1)) n++;
  for (let x = sumarDias(e, 1); noLaborable(x, s) && n < 10; x = sumarDias(x, 1)) n++;
  return n >= 3;
}

/** Anios que toca la estadia (hasta el dia de la ultima manana) y para los que NO hay lista de feriados. @param {string} desde @param {number} noches @param {number[]} anios */
export function aniosSinDato(desde, noches, anios) {
  const a0 = Number(desde.slice(0, 4)), a1 = Number(sumarDias(desde, noches).slice(0, 4));
  const r = [];
  for (let a = a0; a <= a1; a++) if (!anios.includes(a)) r.push(a);
  return r;
}

/** Forma valida de la entrada `feriados`: { anios: entero[], fechas: AAAA-MM-DD[] }. @param {any} f */
export function feriadosValidos(f) {
  return !!f && typeof f === 'object' && Array.isArray(f.anios) && f.anios.every(Number.isInteger) && Array.isArray(f.fechas) && f.fechas.every(fechaValida);
}
