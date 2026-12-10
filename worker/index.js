// Worker de RUTA: sirve los archivos de dist/ y agrega /version y cabeceras de seguridad.
// /version devuelve la huella del commit que la CI desplego (wrangler deploy --var COMMIT:<sha>).

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

/** @param {Response} r */
function conCabeceras(r) {
  const h = new Headers(r.headers);
  h.set('content-security-policy', CSP);
  h.set('x-content-type-options', 'nosniff');
  h.set('referrer-policy', 'no-referrer');
  h.set('permissions-policy', 'geolocation=(), camera=(), microphone=()');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}

export default {
  /** @param {Request} request @param {{ASSETS: {fetch(r: Request): Promise<Response>}, COMMIT?: string}} env */
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/version') {
      return conCabeceras(Response.json({ huella: env.COMMIT ?? 'desconocida' }, { headers: { 'cache-control': 'no-store' } }));
    }
    return conCabeceras(await env.ASSETS.fetch(request));
  },
};
