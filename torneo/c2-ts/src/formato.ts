import type { Moneda } from 'nucleo';

const ARS = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
const USD = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
const CLP = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });

/** Solo para mostrar: los centavos ya vienen redondeados por el nucleo. */
export function dinero(centavos: number, m: Moneda): string {
  const v = centavos / 100;
  switch (m) {
    case 'ARS': return ARS.format(v);
    case 'USD': return USD.format(v);
    case 'CLP': return CLP.format(v);
    default: { const _x: never = m; return String(_x); }
  }
}

export const TEXTO_ERROR: Record<string, string> = {
  moneda_desconocida: 'dato sin moneda conocida',
  cotizacion_faltante: 'falta la cotización',
  cotizacion_invalida: 'la cotización no es válida',
  centavos_invalidos: 'un importe no es válido',
  rubro_origen_desconocido: 'un rubro u origen no es conocido',
};
