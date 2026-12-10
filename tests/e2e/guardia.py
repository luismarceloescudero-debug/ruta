"""P11: las pruebas no abren nada real. Uso: python -X utf8 tests/e2e/guardia.py [--url URL]
Carga la app con todas las salidas a internet capturadas y canceladas, aprieta Reservar y comprueba que:
- se intento salir a booking.com (la guardia vio la salida) y NINGUNA salida llego a la red,
- no hay enlaces mailto:, tel: ni wa.me reales sin pasar por la guardia (0 mailto reales)."""
import argparse
import os
import sys
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("--url", default=os.environ.get("RUTA_URL", "http://127.0.0.1:8787"))
a = ap.parse_args()
propio = urlparse(a.url).netloc
vistas, llegaron, fallas = [], [], []
with sync_playwright() as p:
    nav = p.chromium.launch()
    ctx = nav.new_context()

    def ruta(r):
        if urlparse(r.request.url).netloc == propio:
            return r.continue_()
        vistas.append(r.request.url)
        return r.abort()
    ctx.route("**/*", ruta)
    ctx.on("requestfinished", lambda req: llegaron.append(req.url) if urlparse(req.url).netloc != propio else None)
    pag = ctx.new_page()
    pag.goto(a.url)
    pag.wait_for_selector("button.principal")
    pag.click("button.principal")
    pag.wait_for_selector("a.reservar")
    esquemas = pag.eval_on_selector_all("a[href]", "els => els.map(e => e.getAttribute('href').split(':')[0])")
    if any(e in ("mailto", "tel") for e in esquemas):
        fallas.append("hay enlaces mailto: o tel: directos")
    try:
        with ctx.expect_page(timeout=5000):
            pag.locator("a.reservar").first.click()
    except Exception:
        fallas.append("Reservar no abrio nada que la guardia pudiera ver")
    nav.close()
if not any("booking.com" in v for v in vistas):
    fallas.append("la guardia no vio la salida a booking.com")
if llegaron:
    fallas.append(f"salidas que llegaron a internet: {llegaron}")
print(f"guardia: salidas vistas {len(vistas)}, llegadas a internet {len(llegaron)}, fallas {len(fallas)}")
for f in fallas:
    print("FALLA", f)
sys.exit(1 if fallas else 0)
