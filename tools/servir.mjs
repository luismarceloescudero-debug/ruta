// Servidor estatico minimo para pruebas locales: node tools/servir.mjs <carpeta> <puerto>
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';

const [carpeta, puerto] = [process.argv[2], Number(process.argv[3])];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.pmtiles': 'application/octet-stream' };

createServer(async (req, res) => {
  const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const archivo = normalize(join(carpeta, ruta.endsWith('/') ? ruta + 'index.html' : ruta));
  if (!archivo.startsWith(normalize(carpeta))) { res.writeHead(403).end(); return; }
  try {
    const datos = await readFile(archivo);
    const cab = { 'content-type': MIME[extname(archivo)] ?? 'application/octet-stream', 'cache-control': 'no-cache' };
    if (/gzip/.test(req.headers['accept-encoding'] ?? '') && extname(archivo) !== '.pmtiles') { // como un hosting real
      res.writeHead(200, { ...cab, 'content-encoding': 'gzip', vary: 'accept-encoding' });
      res.end(gzipSync(datos, { level: 6 }));
    } else { res.writeHead(200, cab); res.end(datos); }
  } catch { res.writeHead(404).end('no encontrado'); }
}).listen(puerto, '127.0.0.1', () => console.log(`sirviendo ${carpeta} en http://127.0.0.1:${puerto}`));
