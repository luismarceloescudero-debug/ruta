export * from './tipos.ts';
export { total, rango, aMoneda } from './cuentas.ts';
/** El nucleo en TypeScript es sincrono: no hay nada que iniciar. (El del candidato 3 si.) */
export const iniciar = (): Promise<void> => Promise.resolve();
