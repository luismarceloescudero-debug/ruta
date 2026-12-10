import { readFileSync, writeFileSync } from 'node:fs';
import { iniciar, total, rango, aMoneda } from './src/nucleo/index.ts';

await iniciar(readFileSync(new URL('./src/nucleo/nucleo.wasm', import.meta.url)));
const casos = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const FN = { total: (a) => total(a[0]), rango: (a) => rango(a[0]), aMoneda: (a) => aMoneda(a[0], a[1], a[2], a[3]) };
writeFileSync(process.argv[3], JSON.stringify(casos.map((c) => ({ id: c.id, ...FN[c.fn](c.args) }))));
