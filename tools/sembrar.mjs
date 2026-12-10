// P05: siembra errores en el nucleo y mira si las pruebas los atrapan. Uso: node tools/sembrar.mjs --min 90 --n 30 [--semilla 1]
// Cada mutante cambia UN punto de src/nucleo.js o src/enlaces.js; se corren las pruebas unitarias. Atrapado = fallan (o el codigo no carga).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? Number(a[i + 1]) : d; };
const [min, n, semilla] = [opt('--min', 90), opt('--n', 30), opt('--semilla', 1)];
const ARCHIVOS = ['src/nucleo.js', 'src/enlaces.js'];
const OPERADORES = [
  [/(\d+)n(?=[,\s}])/g, (m, d) => `${Number(d) + 1}n`, 'literal bigint +1'],
  [/ < /g, () => ' <= ', '< por <='], [/ <= /g, () => ' < ', '<= por <'], [/ >= /g, () => ' > ', '>= por >'], [/ > /g, () => ' >= ', '> por >='],
  [/ === /g, () => ' !== ', '=== por !=='], [/ !== /g, () => ' === ', '!== por ==='],
  [/ && /g, () => ' || ', '&& por ||'], [/ \|\| /g, () => ' && ', '|| por &&'],
  [/ \+ /g, () => ' - ', '+ por -'], [/ \* /g, () => ' + ', '* por +'], [/ - /g, () => ' + ', '- por +'],
  [/isSafeInteger/g, () => 'isInteger', 'isSafeInteger por isInteger'],
  [/'https:'/g, () => "'http:'", 'https por http'],
  [/'ARS'/g, () => "'USD'", "'ARS' por 'USD'"],
  [/slice\(0, 10\)/g, () => 'slice(0, 9)', 'slice 10 por 9'],
  [/Math\.max\(1, /g, () => 'Math.max(0, ', 'max(1 por max(0'], [/Math\.ceil/g, () => 'Math.floor', 'ceil por floor'],
  [/'\.'/g, () => "''", 'punto del subdominio'],
  [/return error\(/g, () => 'return ok(', 'error por ok'],
];
const original = Object.fromEntries(ARCHIVOS.map((f) => [f, readFileSync(f, 'utf8')]));
const mutantes = [];
for (const f of ARCHIVOS) {
  const lineas = original[f].split('\n');
  lineas.forEach((l, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(l) || /^\s*\/\*\*/.test(l)) return; // no mutar comentarios
    for (const [re, cambio, nombre] of OPERADORES) {
      for (const m of l.matchAll(new RegExp(re.source, 'g'))) {
        const nueva = l.slice(0, m.index) + cambio(...m) + l.slice(m.index + m[0].length);
        if (nueva !== l) mutantes.push({ f, i, nombre, texto: [...lineas.slice(0, i), nueva, ...lineas.slice(i + 1)].join('\n') });
      }
    }
  });
}
let s = semilla; const azar = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
for (let i = mutantes.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [mutantes[i], mutantes[j]] = [mutantes[j], mutantes[i]]; }
const elegidos = mutantes.slice(0, Math.max(n, 30));
let atrapados = 0; const vivos = [];
try {
  for (const m of elegidos) {
    writeFileSync(m.f, m.texto);
    const r = spawnSync('node', ['--test', ...readdirSync('tests/unit').filter((f) => f.endsWith('.test.mjs')).map((f) => `tests/unit/${f}`)], { encoding: 'utf8' });
    if (r.status !== 0) atrapados++; else vivos.push(`${m.f}:${m.i + 1} ${m.nombre}`);
  }
} finally {
  for (const f of ARCHIVOS) writeFileSync(f, original[f]);
}
const pct = (100 * atrapados) / elegidos.length;
console.log(`mutacion: ${atrapados} de ${elegidos.length} atrapados (${pct.toFixed(0)} %, minimo ${min} %; sitios posibles: ${mutantes.length})`);
for (const v of vivos) console.log('  sobrevivio:', v);
process.exit(pct >= min && elegidos.length >= 30 ? 0 : 1);
