import type { Cotizaciones, Fila, Rango } from 'nucleo';
import type { Geom } from '@compartido/mapa.ts';

export type Escapada = {
  id: string; nombre: string; destino: string; ruta: string; fecha: string; noches: number; personas: number;
  filas: Fila[]; esperado: Rango; tope: number | null;
};
export type Ruta = { id: string; nombre: string; geom: Geom };
export type Datos = { escapadas: Escapada[]; rutas: Ruta[]; cotizaciones: Cotizaciones };

async function json<T>(nombre: string): Promise<T> {
  const r = await fetch(`./datos/${nombre}.json`);
  if (!r.ok) throw new Error(`No se pudo leer ${nombre} (${r.status})`);
  return (await r.json()) as T;
}

export async function cargarDatos(): Promise<Datos> {
  const [escapadas, rutas, cotizaciones] = await Promise.all([
    json<Escapada[]>('escapadas'), json<Ruta[]>('rutas'), json<Cotizaciones>('cotizaciones'),
  ]);
  return { escapadas, rutas, cotizaciones };
}
