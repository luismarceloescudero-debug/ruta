// Candidato 1: JS vanilla con modulos ES, sin build. Tipos solo en JSDoc (nadie los comprueba).
/** @typedef {{nombre:string, rubro:string, origen:string, sem?:string, centavos:number}} Fila */

const INCERT = {
  nafta: { supuesto: 20n, oficial: 5n, web: 10n, manual: 10n },
  peajes: { manual: 10n },
  'cruce de frontera': { supuesto: 20n },
  micro: { supuesto: 25n },
  avion: { supuesto: 35n },
  alojamiento: { cotizacion: 5n, web: 15n, guardado: 25n, ia: 25n, supuesto: 40n, manual: 10n },
  'noches de paso': { supuesto: 40n },
  comida: { supuesto: 25n, manual: 10n },
  actividades: { guardado: 20n, web: 15n, supuesto: 30n, manual: 10n },
};
const ok = (v) => ({ ok: v });
const error = (e) => ({ error: e });
const valido = (c) => typeof c === 'number' && Number.isSafeInteger(c) && c >= 0;
const dividir = (a, b) => (2n * a + b) / (2n * b);

function fraccion(m, cot) {
  if (m === 'ARS') return ok({ n: 1n, d: 1n });
  if (m !== 'USD' && m !== 'CLP') return error('moneda_desconocida');
  const c = cot[m];
  if (!c) return error('cotizacion_faltante');
  const t = /^(\d+)(?:\.(\d+))?$/.exec(String(c.valor));
  if (!t) return error('cotizacion_invalida');
  const dec = t[2] ?? '';
  const n = BigInt(t[1] + dec);
  if (n <= 0n) return error('cotizacion_invalida');
  return ok({ n, d: 10n ** BigInt(dec.length) });
}

/** @param {Fila[]} filas */
export function total(filas) {
  let s = 0n;
  for (const f of filas) {
    if (!valido(f.centavos)) return error('centavos_invalidos');
    s += BigInt(f.centavos);
  }
  return ok(Number(s));
}

/** @param {Fila[]} filas */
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

export function aMoneda(centavos, de, a, cot) {
  if (!valido(centavos)) return error('centavos_invalidos');
  const rd = fraccion(de, cot);
  if (rd.error) return rd;
  const ra = fraccion(a, cot);
  if (ra.error) return ra;
  return ok(Number(dividir(BigInt(centavos) * rd.ok.n * ra.ok.d, rd.ok.d * ra.ok.n)));
}
