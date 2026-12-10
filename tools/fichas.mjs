// P16: toda dependencia con ficha aprobada. Uso: node tools/fichas.mjs
// Cada dependencia de package.json y de cada Cargo.toml debe tener una fila "| nombre |" en docs/fichas.md,
// y los lockfiles deben estar versionados.
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).split('\n').filter(Boolean);
const versionados = git('ls-files');
const fichas = readFileSync('docs/fichas.md', 'utf8');
const conFicha = (n) => new RegExp(`^\\|\\s*\`?${n.replace(/[/@.-]/g, '\\$&')}\`?\\s*\\|`, 'mi').test(fichas);
const fallas = [];
const deps = [];

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
for (const k of ['dependencies', 'devDependencies']) deps.push(...Object.keys(pkg[k] ?? {}));
for (const f of versionados.filter((p) => p.endsWith('Cargo.toml'))) {
  let seccion = '';
  for (const l of readFileSync(f, 'utf8').split('\n')) {
    const s = /^\[(.+)\]/.exec(l.trim());
    if (s) { seccion = s[1]; continue; }
    const d = /^([A-Za-z0-9_-]+)\s*=/.exec(l.trim());
    if (d && /^(dev-|build-)?dependencies/.test(seccion)) deps.push(d[1]);
  }
}
for (const d of deps) if (!conFicha(d)) fallas.push(`sin ficha en docs/fichas.md: ${d}`);
for (const lock of ['package-lock.json']) if (!versionados.includes(lock) && existsSync('package.json')) fallas.push(`lockfile sin versionar: ${lock}`);
for (const f of versionados.filter((p) => p.endsWith('Cargo.toml'))) {
  const lock = f.replace('Cargo.toml', 'Cargo.lock');
  if (!versionados.includes(lock)) fallas.push(`lockfile sin versionar: ${lock}`);
}
console.log(`dependencias revisadas: ${deps.length} | fallas: ${fallas.length}`);
for (const f of fallas) console.log('FALLA', f);
process.exit(fallas.length ? 1 : 0);
