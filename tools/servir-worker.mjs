// Simula Cloudflare Workers en local SIN instalar wrangler: corre worker/index.js de verdad y le da un ASSETS que lee dist/.
// Uso: node tools/servir-worker.mjs [puerto] [commit]   (commit por defecto: git rev-parse HEAD)
// Sirve para probar /version, la CSP y las pruebas en vivo antes de que exista el despliegue real.
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { extname, join, normalize, resolve } from 'node:path';
import worker from '../worker/index.js';

const puerto = Number(process.argv[2] ?? 8787);
const HEAD = () => execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const commit = process.argv[3] ?? HEAD();
const dist = resolve('dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };

const env = {
  get COMMIT() { return process.argv[3] ?? HEAD(); }, // sin argumento, sigue al commit actual (como un despliegue recien hecho)
  ASSETS: {
    async fetch(req) {
      const ruta = decodeURIComponent(new URL(req.url).pathname);
      const archivo = normalize(join(dist, ruta.endsWith('/') ? ruta + 'index.html' : ruta));
      if (!archivo.startsWith(dist)) return new Response('prohibido', { status: 403 });
      try {
        return new Response(await readFile(archivo), { headers: { 'content-type': MIME[extname(archivo)] ?? 'application/octet-stream', 'cache-control': 'no-cache' } });
      } catch { return new Response('no encontrado', { status: 404 }); }
    },
  },
};

createServer(async (req, res) => {
  const r = await worker.fetch(new Request(new URL(req.url, `http://127.0.0.1:${puerto}`), { method: req.method }), env);
  const cab = Object.fromEntries(r.headers);
  let cuerpo = Buffer.from(await r.arrayBuffer());
  if (/gzip/.test(req.headers['accept-encoding'] ?? '')) { // como Cloudflare, que comprime solo
    cuerpo = gzipSync(cuerpo, { level: 6 });
    cab['content-encoding'] = 'gzip';
    cab.vary = 'accept-encoding';
  }
  res.writeHead(r.status, cab);
  res.end(cuerpo);
}).listen(puerto, '127.0.0.1', () => console.log(`worker local en http://127.0.0.1:${puerto} (commit ${commit.slice(0, 7)})`));
