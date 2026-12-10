import { error, ok, type CodigoError, type Cotizaciones, type Fila, type Rango, type Resultado } from '../../../c2-ts/src/nucleo/tipos.ts';
export * from '../../../c2-ts/src/nucleo/tipos.ts';

type Motor = { memory: WebAssembly.Memory; reservar(n: number): number; calc(p: number, n: number): bigint };
let motor: Motor | undefined;

export async function iniciar(bytes?: BufferSource): Promise<void> {
  if (motor) return;
  const origen = bytes ?? (await (await fetch(new URL('./nucleo.wasm', import.meta.url))).arrayBuffer());
  const { instance } = await WebAssembly.instantiate(origen, {});
  motor = instance.exports as unknown as Motor;
}

function llamar(pedido: string): Resultado<string> {
  if (!motor) throw new Error('nucleo sin iniciar');
  const entrada = new TextEncoder().encode(pedido);
  const p = motor.reservar(entrada.length);
  new Uint8Array(motor.memory.buffer, p, entrada.length).set(entrada);
  const r = motor.calc(p, entrada.length);
  const ptr = Number(r >> 32n), len = Number(r & 0xffffffffn);
  const texto = new TextDecoder().decode(new Uint8Array(motor.memory.buffer, ptr, len));
  return texto.startsWith('ok:') ? ok(texto.slice(3)) : error(texto.slice(4) as CodigoError);
}

const limpio = (s: string | undefined) => !/[|\n]/.test(s ?? '');
const lineas = (filas: Fila[]) => filas.map((f) => `${f.rubro}|${f.origen}|${f.sem ?? ''}|${String(f.centavos)}`).join('\n');
const filasOk = (filas: Fila[]) => filas.every((f) => limpio(f.rubro) && limpio(f.origen) && limpio(f.sem));

export function total(filas: Fila[]): Resultado<number> {
  const r = llamar(`T\n${lineas(filas)}`);
  return 'error' in r ? r : ok(Number(r.ok));
}

export function rango(filas: Fila[]): Resultado<Rango> {
  if (!filasOk(filas)) return error('rubro_origen_desconocido');
  const r = llamar(`R\n${lineas(filas)}`);
  if ('error' in r) return r;
  const [min, prob, max] = r.ok.split(',').map(Number) as [number, number, number];
  return ok({ min, prob, max });
}

export function aMoneda(centavos: number, de: string, a: string, cot: Cotizaciones): Resultado<number> {
  if (!limpio(de) || !limpio(a)) return error('moneda_desconocida');
  const val = (m: 'USD' | 'CLP') => (cot[m] ? String(cot[m]!.valor) : '-');
  const r = llamar(`M\n${String(centavos)}|${de}|${a}|${val('USD')}|${val('CLP')}`);
  return 'error' in r ? r : ok(Number(r.ok));
}
