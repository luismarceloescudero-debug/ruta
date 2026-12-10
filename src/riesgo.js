// Probabilidad de que un presupuesto entre en lo que el usuario tiene. Supuesto declarado: el total se reparte como una
// distribucion triangular entre el minimo, el valor probable (la moda) y el maximo del rango. Enteros (bigint), un redondeo.

/** @param {unknown} c */
const valido = (c) => typeof c === 'number' && Number.isSafeInteger(c) && c >= 0;

/**
 * Porcentaje entero (0 a 100) de probabilidad de que el total sea <= presupuesto.
 * @param {{ min: number, prob: number, max: number }} r @param {number} presupuesto
 * @returns {{ ok: number } | { error: 'centavos_invalidos' | 'rango_invalido' }}
 */
export function probEntra(r, presupuesto) {
  if (!valido(presupuesto) || !valido(r.min) || !valido(r.prob) || !valido(r.max)) return { error: 'centavos_invalidos' };
  if (!(r.min < r.prob && r.prob < r.max)) return { error: 'rango_invalido' };
  const a = BigInt(r.min), c = BigInt(r.prob), b = BigInt(r.max), x = BigInt(presupuesto);
  if (x <= a) return { ok: 0 };
  if (x >= b) return { ok: 100 };
  const [num, den] = x <= c
    ? [100n * (x - a) ** 2n, (b - a) * (c - a)]
    : [100n * ((b - a) * (b - c) - (b - x) ** 2n), (b - a) * (b - c)];
  return { ok: Number((2n * num + den) / (2n * den)) };
}
