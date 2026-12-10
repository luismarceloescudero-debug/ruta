// Motor de los 3 presupuestos (Economico, Medio, Confort). Funcion pura: misma entrada, misma salida.
// Todos los importes son SUPUESTOS DE DEMOSTRACION (origen 'supuesto', incertidumbre alta y visible) hasta cargar precios reales.
// Las cuentas de plata las hace el nucleo (centavos enteros, bigint); aca solo se arman las filas.
import { total, rango } from './nucleo.js';
import { distanciaKm } from './geo.js';
import { sumarDias } from './enlaces.js';
import { VEHICULOS, VEHICULO_DEFECTO, MAX_MESES, fechaValida, estadia, mesesHasta } from './tarifas.js';
import { ajusteInflacion, parsearIpc } from './inflacion.js';
import { probEntra } from './riesgo.js';
import { conjuntoFeriados, nocheLarga, aniosSinDato, feriadosValidos } from './feriados.js';

/** @typedef {import('./geo.js').Lugar} Lugar */
/** vehiculoId, desde (AAAA-MM-DD de la salida) e ipc ({ mensual: '2.2', ... }) son opcionales: sin ellos da lo mismo que la fase 0.
 * @typedef {{ origenId: string, destinoId: string, personas: number, noches: number, horasManejo: number, presupuesto: number | null, vehiculoId?: string, desde?: string, ipc?: { mensual: string, fecha?: string, fuente?: string }, feriados?: { anios: number[], fechas: string[] } }} Entrada */

export const KM_POR_HORA = 80; // velocidad media supuesta
export const FACTOR_RUTA = 1.3; // la ruta real es mas larga que la linea recta
const PEAJES_CENTAVOS_POR_100KM = 250_000; // $ 2.500 por cada 100 km
const FRONTERA_CENTAVOS = 6_000_000; // $ 60.000 por el auto (seguro y tramites), ida y vuelta

/** Tarifas en centavos de peso. Cada nivel tiene su nafta, su alojamiento, su comida y sus actividades. */
export const NIVELES = [
  { id: 'economico', nombre: 'Económico', nafta: 140_000, hotel: 3_500_000, paso: 2_800_000, comida: 1_400_000, actividades: 500_000, naftaNombre: 'Nafta común', gasoil: 145_000, gasoilNombre: 'Gasoil común' },
  { id: 'medio', nombre: 'Medio', nafta: 140_000, hotel: 7_000_000, paso: 5_500_000, comida: 2_800_000, actividades: 1_200_000, naftaNombre: 'Nafta común', gasoil: 145_000, gasoilNombre: 'Gasoil común' },
  { id: 'confort', nombre: 'Confort', nafta: 170_000, hotel: 14_000_000, paso: 11_000_000, comida: 5_500_000, actividades: 2_500_000, naftaNombre: 'Nafta premium', gasoil: 175_000, gasoilNombre: 'Gasoil premium' },
];

/** @param {unknown} n @param {number} min @param {number} max */
const entero = (n, min, max) => typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
/** a / b redondeado .5 hacia arriba, enteros positivos (valores chicos: sin bigint). @param {number} a @param {number} b */
const medio = (a, b) => Math.floor((2 * a + b) / (2 * b));

/**
 * @param {Entrada} e @param {Lugar[]} lugares
 * @returns {{ ok: { km: number, horasIda: number, nochesPaso: number, litros: number, vehiculo: import('./tarifas.js').Vehiculo, temporada: ReturnType<typeof estadia> | null, feriados: { nochesLargas: number, sinDato: number[] } | null, inflacion: { meses: number, mensual: string } | null, propuestas: any[] } } | { error: string }}
 */
export function armar(e, lugares) {
  const o = lugares.find((l) => l.id === e.origenId), d = lugares.find((l) => l.id === e.destinoId);
  if (!o || !d) return { error: 'lugar_desconocido' };
  if (o.id === d.id) return { error: 'mismo_lugar' };
  if (!entero(e.personas, 1, 20)) return { error: 'personas_invalidas' };
  if (!entero(e.noches, 1, 60)) return { error: 'noches_invalidas' };
  if (!entero(e.horasManejo, 1, 12)) return { error: 'horas_invalidas' };
  if (e.presupuesto !== null && !(typeof e.presupuesto === 'number' && Number.isSafeInteger(e.presupuesto) && e.presupuesto >= 0)) return { error: 'presupuesto_invalido' };
  const vehiculo = VEHICULOS.find((v) => v.id === (e.vehiculoId === undefined ? VEHICULO_DEFECTO : e.vehiculoId));
  if (!vehiculo) return { error: 'vehiculo_desconocido' };
  const conFecha = e.desde !== undefined;
  if (conFecha && !fechaValida(e.desde)) return { error: 'fecha_invalida' };
  const meses = conFecha ? mesesHasta(/** @type {string} */ (e.desde)) : 0;
  if (meses > MAX_MESES) return { error: 'fecha_fuera_de_rango' };
  if (meses > 0 && e.ipc === undefined) return { error: 'ipc_faltante' };
  if (e.ipc !== undefined && !parsearIpc(e.ipc?.mensual)) return { error: 'ipc_invalido' };
  if (e.feriados !== undefined && !feriadosValidos(e.feriados)) return { error: 'feriados_invalidos' };

  const km = Math.round(distanciaKm(o, d) * FACTOR_RUTA);
  const horasIda = Math.ceil(km / KM_POR_HORA);
  const nochesPaso = 2 * (Math.ceil(horasIda / e.horasManejo) - 1);
  const habitaciones = Math.ceil(e.personas / 2);
  const dias = e.noches + nochesPaso + 1;
  const litros = Math.ceil((2 * km * vehiculo.dl100) / 1000);
  const cruza = o.pais !== d.pais;
  const fechas = conFecha ? conjuntoFeriados(e.feriados?.fechas ?? []) : null;
  const larga = (/** @type {string} */ d) => nocheLarga(d, /** @type {Set<string>} */ (fechas));
  const temporada = conFecha ? estadia(/** @type {string} */ (e.desde), e.noches, larga) : null;
  const feriados = conFecha ? { nochesLargas: Array.from({ length: e.noches }, (_, i) => i).filter((i) => larga(sumarDias(/** @type {string} */ (e.desde), i))).length, sinDato: aniosSinDato(/** @type {string} */ (e.desde), e.noches, e.feriados?.anios ?? []) } : null;
  const permil = temporada ? temporada.permil : 1000 * e.noches;
  const gasoil = vehiculo.combustible === 'gasoil';
  const conInflacion = meses > 0 && e.ipc !== undefined;

  const propuestas = NIVELES.map((n) => {
    /** @type {import('./nucleo.js').Fila[]} */
    const filas = [
      { nombre: `${gasoil ? n.gasoilNombre : n.naftaNombre} (${2 * km} km ida y vuelta)`, rubro: gasoil ? 'gasoil' : 'nafta', origen: 'supuesto', centavos: litros * (gasoil ? n.gasoil : n.nafta) },
      { nombre: 'Peajes', rubro: 'peajes', origen: 'supuesto', centavos: Math.round((2 * km * PEAJES_CENTAVOS_POR_100KM) / 100) },
    ];
    if (cruza) filas.push({ nombre: 'Cruce de frontera (seguro y trámites)', rubro: 'cruce de frontera', origen: 'supuesto', centavos: FRONTERA_CENTAVOS });
    if (nochesPaso > 0) filas.push({ nombre: `Noches de paso (${nochesPaso})`, rubro: 'noches de paso', origen: 'supuesto', centavos: nochesPaso * habitaciones * n.paso });
    const nota = temporada ? `, ${temporada.alta} en temporada alta, ${temporada.baja} en baja` : '';
    filas.push(
      { nombre: `Alojamiento en destino (${e.noches} noches, ${habitaciones} hab.${nota})`, rubro: 'alojamiento', origen: 'supuesto', centavos: medio(habitaciones * n.hotel * permil, 1000) },
      { nombre: `Comidas (${dias} días, ${e.personas} pers.)`, rubro: 'comida', origen: 'supuesto', centavos: dias * e.personas * n.comida },
      { nombre: `Actividades (${e.noches + 1} días, ${e.personas} pers.)`, rubro: 'actividades', origen: 'supuesto', centavos: (e.noches + 1) * e.personas * n.actividades },
    );
    if (conInflacion) {
      const base = total(filas);
      if ('error' in base) throw new Error(`fila invalida en ${n.id}: ${base.error}`);
      const aj = ajusteInflacion(base.ok, meses, e.ipc?.mensual);
      if ('error' in aj) return { error: aj.error };
      filas.push({ nombre: `Inflación esperada (${meses} ${meses === 1 ? 'mes' : 'meses'} al ${e.ipc?.mensual} % mensual)`, rubro: 'inflacion', origen: 'supuesto', centavos: aj.ok });
    }
    const t = total(filas), r = rango(filas);
    if ('error' in t || 'error' in r) throw new Error(`fila invalida en ${n.id}: ${JSON.stringify(['error' in t ? t : r])}`); // bug propio, no dato del usuario
    const entra = e.presupuesto === null ? null : t.ok <= e.presupuesto;
    const pe = e.presupuesto === null ? null : probEntra(r.ok, e.presupuesto);
    if (pe && 'error' in pe) throw new Error(`rango invalido en ${n.id}: ${pe.error}`);
    return { id: n.id, nombre: n.nombre, filas, total: t.ok, rango: r.ok, entra, diferencia: e.presupuesto === null ? null : e.presupuesto - t.ok, probEntra: pe ? pe.ok : null };
  });
  const malo = propuestas.find((p) => 'error' in p);
  if (malo) return { error: /** @type {any} */ (malo).error };
  return { ok: { km, horasIda, nochesPaso, litros, vehiculo, temporada, feriados, inflacion: conInflacion ? { meses, mensual: /** @type {string} */ (e.ipc?.mensual) } : null, propuestas } };
}
