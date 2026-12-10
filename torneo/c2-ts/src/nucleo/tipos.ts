export const MONEDAS = ['ARS', 'USD', 'CLP'] as const;
export type Moneda = (typeof MONEDAS)[number];

export type Fila = { nombre: string; rubro: string; origen: string; sem?: string; centavos: number };
export type Cotizacion = { valor: string; fecha: string; fuente: string };
export type Cotizaciones = Partial<Record<Exclude<Moneda, 'ARS'>, Cotizacion>>;
export type Rango = { min: number; prob: number; max: number };

export type CodigoError =
  | 'moneda_desconocida'
  | 'cotizacion_faltante'
  | 'cotizacion_invalida'
  | 'centavos_invalidos'
  | 'rubro_origen_desconocido';

/** Dato malo = error con codigo; la pantalla lo muestra. Nunca se vuelve 0 ni pesos. */
export type Resultado<T> = { ok: T } | { error: CodigoError };

export const ok = <T>(v: T): Resultado<T> => ({ ok: v });
export const error = (e: CodigoError): Resultado<never> => ({ error: e });
