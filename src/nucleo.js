// Nucleo de cuentas de RUTA. Plata en centavos enteros, cuentas con bigint, redondeo .5 hacia arriba UNA sola vez.
// Dato malo = { error: codigo }. Nunca se vuelve 0 ni pesos. Tipos en JSDoc, comprobados con `tsc --checkJs`.

/** @typedef {'ARS' | 'USD' | 'CLP'} Moneda */
/** @typedef {'moneda_desconocida' | 'cotizacion_faltante' | 'cotizacion_invalida' | 'centavos_invalidos' | 'rubro_origen_desconocido'} CodigoError */
/** @typedef {{ nombre: string, rubro: string, origen: string, sem?: string, centavos: number }} Fila */
/** @typedef {{ valor: string, fecha: string, fuente: string }} Cotizacion */
/** @typedef {{ USD?: Cotizacion, CLP?: Cotizacion }} Cotizaciones */
/** @typedef {{ min: number, prob: number, max: number }} Rango */
/** @template T @typedef {{ ok: T } | { error: CodigoError }} Resultado */

/** Lista unica de monedas: agregar una aca la hace valida en todo el nucleo (y en el tipo Moneda de arriba). */
export const MONEDAS = /** @type {const} */ (['ARS', 'USD', 'CLP']);

/** Incertidumbre en centesimos (20 = 20 %). Un par rubro/origen que no esta aca es error. @type {Record<string, Record<string, bigint>>} */
const INCERT = {
  nafta: { supuesto: 20n, oficial: 5n, web: 10n, manual: 10n },
  gasoil: { supuesto: 20n, oficial: 5n, web: 10n, manual: 10n },
  inflacion: { supuesto: 50n, publicado: 30n },
  peajes: { manual: 10n, supuesto: 30n },
  'cruce de frontera': { supuesto: 20n },
  micro: { supuesto: 25n },
  avion: { supuesto: 35n },
  alojamiento: { cotizacion: 5n, web: 15n, guardado: 25n, ia: 25n, supuesto: 40n, manual: 10n },
  'noches de paso': { supuesto: 40n },
  comida: { supuesto: 25n, manual: 10n },
  actividades: { guardado: 20n, web: 15n, supuesto: 30n, manual: 10n },
};

/** @param {CodigoError} e @returns {{ error: CodigoError }} */
const error = (e) => ({ error: e });
/** @template T @param {T} v @returns {{ ok: T }} */
const ok = (v) => ({ ok: v });
/** @param {unknown} c @returns {c is number} */
const valido = (c) => typeof c === 'number' && Number.isSafeInteger(c) && c >= 0;
/** a / b redondeado .5 hacia arriba, con enteros positivos. @param {bigint} a @param {bigint} b */
const dividir = (a, b) => (2n * a + b) / (2n * b);
/** @param {string} m @returns {m is Moneda} */
const esMoneda = (m) => /** @type {readonly string[]} */ (MONEDAS).includes(m);

/** Cotizacion decimal «1450.5» como fraccion n / 10^k (pesos por 1 unidad de la moneda). @param {string} m @param {Cotizaciones} cot */
function fraccion(m, cot) {
  if (!esMoneda(m)) return error('moneda_desconocida');
  if (m === 'ARS') return ok({ n: 1n, d: 1n });
  const c = cot[m];
  if (!c) return error('cotizacion_faltante');
  const t = /^(\d+)(?:\.(\d+))?$/.exec(String(c.valor));
  if (!t) return error('cotizacion_invalida');
  const dec = t[2] ?? '';
  const n = BigInt(t[1] + dec);
  if (n <= 0n) return error('cotizacion_invalida');
  return ok({ n, d: 10n ** BigInt(dec.length) });
}

/** @param {Fila[]} filas @returns {Resultado<number>} */
export function total(filas) {
  let s = 0n;
  for (const f of filas) {
    if (!valido(f.centavos)) return error('centavos_invalidos');
    s += BigInt(f.centavos);
  }
  return ok(Number(s));
}

/** @param {Fila[]} filas @returns {Resultado<Rango>} */
export function rango(filas) {
  let pr = 0n, mn = 0n, mx = 0n;
  for (const f of filas) {
    if (!valido(f.centavos)) return error('centavos_invalidos');
    if (!Object.hasOwn(INCERT, f.rubro) || !Object.hasOwn(INCERT[f.rubro], f.origen)) return error('rubro_origen_desconocido');
    let p = INCERT[f.rubro][f.origen];
    if (f.origen === 'guardado' && f.sem === 'rojo' && p < 40n) p = 40n;
    const c = BigInt(f.centavos);
    pr += c; mn += c * (100n - p); mx += c * (100n + p);
  }
  return ok({ min: Number(dividir(mn, 100n)), prob: Number(pr), max: Number(dividir(mx, 100n)) });
}

/** @param {number} centavos @param {string} de @param {string} a @param {Cotizaciones} cot @returns {Resultado<number>} */
export function aMoneda(centavos, de, a, cot) {
  if (!valido(centavos)) return error('centavos_invalidos');
  const rd = fraccion(de, cot);
  if ('error' in rd) return rd;
  const ra = fraccion(a, cot);
  if ('error' in ra) return ra;
  return ok(Number(dividir(BigInt(centavos) * rd.ok.n * ra.ok.d, rd.ok.d * ra.ok.n)));
}
