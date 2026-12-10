import { error, ok, type Cotizaciones, type Fila, type Moneda, type Rango, type Resultado } from './tipos.ts';

// Incertidumbre en centesimos (20 = 20 %). Un par rubro/origen que no esta aca es error.
const INCERT: Record<string, Record<string, bigint>> = {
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

const centavosValidos = (c: unknown): c is number => typeof c === 'number' && Number.isSafeInteger(c) && c >= 0;

/** a / b redondeado .5 hacia arriba, con enteros positivos. */
const dividir = (a: bigint, b: bigint): bigint => (2n * a + b) / (2n * b);

/** Cotizacion decimal «1450.5» como fraccion n / 10^k. */
function fraccion(m: Moneda, cot: Cotizaciones): Resultado<{ n: bigint; d: bigint }> {
  switch (m) {
    case 'ARS':
      return ok({ n: 1n, d: 1n });
    case 'USD':
    case 'CLP': {
      const c = cot[m];
      if (!c) return error('cotizacion_faltante');
      const t = /^(\d+)(?:\.(\d+))?$/.exec(String(c.valor));
      if (!t) return error('cotizacion_invalida');
      const dec = t[2] ?? '';
      const n = BigInt(t[1] + dec);
      if (n <= 0n) return error('cotizacion_invalida');
      return ok({ n, d: 10n ** BigInt(dec.length) });
    }
    default: {
      const _exhaustivo: never = m;
      return error('moneda_desconocida');
    }
  }
}

const esMoneda = (m: string): m is Moneda => m === 'ARS' || m === 'USD' || m === 'CLP';

export function total(filas: Fila[]): Resultado<number> {
  let s = 0n;
  for (const f of filas) {
    if (!centavosValidos(f.centavos)) return error('centavos_invalidos');
    s += BigInt(f.centavos);
  }
  return ok(Number(s));
}

export function rango(filas: Fila[]): Resultado<Rango> {
  let pr = 0n, mn = 0n, mx = 0n;
  for (const f of filas) {
    if (!centavosValidos(f.centavos)) return error('centavos_invalidos');
    const p0 = INCERT[f.rubro]?.[f.origen];
    if (p0 === undefined || !Object.hasOwn(INCERT, f.rubro) || !Object.hasOwn(INCERT[f.rubro]!, f.origen)) return error('rubro_origen_desconocido');
    const p = f.origen === 'guardado' && f.sem === 'rojo' && p0 < 40n ? 40n : p0;
    const c = BigInt(f.centavos);
    pr += c;
    mn += c * (100n - p);
    mx += c * (100n + p);
  }
  return ok({ min: Number(dividir(mn, 100n)), prob: Number(pr), max: Number(dividir(mx, 100n)) });
}

export function aMoneda(centavos: number, de: string, a: string, cot: Cotizaciones): Resultado<number> {
  if (!centavosValidos(centavos)) return error('centavos_invalidos');
  if (!esMoneda(de)) return error('moneda_desconocida');
  const rd = fraccion(de, cot);
  if ('error' in rd) return rd;
  if (!esMoneda(a)) return error('moneda_desconocida');
  const ra = fraccion(a, cot);
  if ('error' in ra) return ra;
  // centavos * (rd.n/rd.d) / (ra.n/ra.d)
  return ok(Number(dividir(BigInt(centavos) * rd.ok.n * ra.ok.d, rd.ok.d * ra.ok.n)));
}
