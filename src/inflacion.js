// Inflacion esperada: suma exacta (bigint) de lo que subirian los precios hasta la salida. Un solo redondeo, half-up.
// El IPC mensual viene como texto decimal en porcentaje («2.2»); nunca se convierte a float.

/** @typedef {{ error: 'ipc_invalido' | 'centavos_invalidos' }} Err */

/** Parte entera y decimales del IPC mensual en % como fraccion n / d (por ejemplo 2.2 -> 22 / 10). @param {unknown} m */
export function parsearIpc(m) {
  const t = typeof m === 'string' ? /^(\d{1,2})(?:\.(\d{1,4}))?$/.exec(m) : null;
  if (!t) return null;
  const dec = t[2] ?? '';
  const n = BigInt(t[1] + dec), d = 10n ** BigInt(dec.length);
  return n > 50n * d ? null : { n, d }; // mas de 50 % por mes no es un dato, es un error de carga
}

/**
 * Cuanto suben `base` centavos en `meses` meses al `mensual` % por mes: base x ((1 + m)^meses - 1).
 * @param {number} base @param {number} meses @param {unknown} mensual @returns {{ ok: number } | Err}
 */
export function ajusteInflacion(base, meses, mensual) {
  if (typeof base !== 'number' || !Number.isSafeInteger(base) || base < 0) return { error: 'centavos_invalidos' };
  const p = parsearIpc(mensual);
  if (!p || !Number.isInteger(meses) || meses < 0) return { error: 'ipc_invalido' };
  const cien = 100n * p.d, k = BigInt(meses);
  const num = (cien + p.n) ** k, den = cien ** k;
  return { ok: Number((2n * BigInt(base) * (num - den) + den) / (2n * den)) };
}
