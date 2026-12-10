import test from 'node:test';
import assert from 'node:assert/strict';
import { faseDelDia, posicionAstro, CLIMAS } from '../../src/clima.js';

test('fase del dia segun la hora', () => {
  const casos = [[0, 'noche'], [3, 'noche'], [4.99, 'noche'], [5, 'amanecer'], [7.49, 'amanecer'], [7.5, 'dia'], [12, 'dia'], [17.99, 'dia'], [18, 'atardecer'], [20.49, 'atardecer'], [20.5, 'noche'], [23.99, 'noche']];
  for (const [h, fase] of casos) assert.equal(faseDelDia(h), fase, `hora ${h}`);
});

test('sol de dia, luna de noche; mas alto al mediodia y a medianoche', () => {
  assert.equal(posicionAstro(12).astro, 'sol');
  assert.equal(posicionAstro(0).astro, 'luna');
  assert.equal(posicionAstro(6).astro, 'sol');
  assert.equal(posicionAstro(18).astro, 'luna');
  assert.equal(posicionAstro(12).x, 500);
  assert.ok(posicionAstro(12).y < posicionAstro(8).y && posicionAstro(12).y < posicionAstro(16).y);
  assert.ok(posicionAstro(0).y < posicionAstro(20).y);
  for (let h = 0; h < 24; h += 0.25) { const p = posicionAstro(h); assert.ok(p.x >= 80 && p.x <= 920 && p.y >= 0 && p.y <= 400, `hora ${h}`); }
});

test('cuatro climas con id unico', () => {
  assert.deepEqual(CLIMAS.map((c) => c.id), ['despejado', 'nublado', 'lluvia', 'tormenta']);
});
