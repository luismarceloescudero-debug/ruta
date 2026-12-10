// Guardia de los archivos de datos de la fase 1 (F12): forma, fecha, fuente y nivel. Un dato sin fuente no pasa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aMoneda } from '../../src/nucleo.js';
import { parsearIpc } from '../../src/inflacion.js';
import { fechaValida } from '../../src/tarifas.js';

const leer = (n) => JSON.parse(readFileSync(`public/datos/${n}.json`, 'utf8'));
const NIVELES = ['confirmado', 'publicado', 'estimado', 'manual'];

test('cotizaciones.json: USD y CLP con valor que el nucleo acepta, fecha real, fuente y nivel', () => {
  const cot = leer('cotizaciones');
  for (const m of ['USD', 'CLP']) {
    const c = cot[m];
    assert.ok(c, `falta ${m}`);
    assert.ok(fechaValida(c.fecha), `${m}: fecha ${c.fecha}`);
    assert.ok(typeof c.fuente === 'string' && c.fuente.length > 10, `${m}: fuente`);
    assert.ok(NIVELES.includes(c.nivel), `${m}: nivel ${c.nivel}`);
    assert.ok('ok' in aMoneda(100, 'ARS', m, cot), `${m}: el nucleo no la acepta`);
  }
  assert.ok(Number(cot.USD.valor) > 100 && Number(cot.USD.valor) < 100000, 'USD fuera de lo razonable');
  assert.ok(Number(cot.CLP.valor) > 0.1 && Number(cot.CLP.valor) < 100, 'CLP fuera de lo razonable');
});

test('ipc.json: porcentaje mensual valido, fecha real, fuente y nivel', () => {
  const i = leer('ipc');
  assert.ok(parsearIpc(i.mensual), `mensual ${i.mensual}`);
  assert.ok(fechaValida(i.fecha) && fechaValida(i.traido), 'fechas');
  assert.ok(i.fuente.includes('BCRA'));
  assert.ok(NIVELES.includes(i.nivel));
});
