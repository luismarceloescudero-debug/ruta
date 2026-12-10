"""P07: humo en vivo. Cada boton externo lleva al host esperado, con y sin service worker, y nunca navega el propio sitio.
Uso: python -X utf8 tests/vivo/humo.py --sw con|sin [--url URL]   (URL por defecto: variable RUTA_URL o http://127.0.0.1:8787)
Las salidas a internet se capturan y se cancelan: no se abre nada real (P11)."""
import argparse
import os
import sys
from urllib.parse import urlparse, parse_qs

from playwright.sync_api import sync_playwright

HOSTS_OK = ("booking.com", "airbnb.com.ar", "wa.me", "mail.google.com", "instagram.com")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sw", choices=["con", "sin"], required=True)
    ap.add_argument("--url", default=os.environ.get("RUTA_URL", "http://127.0.0.1:8787"))
    a = ap.parse_args()
    propio = urlparse(a.url).netloc
    capturadas, fallas = [], []
    with sync_playwright() as p:
        nav = p.chromium.launch()
        ctx = nav.new_context(viewport={"width": 390, "height": 844}, service_workers="allow" if a.sw == "con" else "block")

        def ruta(r):
            if urlparse(r.request.url).netloc == propio:
                return r.continue_()
            capturadas.append(r.request.url)
            return r.abort()
        ctx.route("**/*", ruta)
        pag = ctx.new_page()
        pag.goto(a.url)
        pag.wait_for_selector("button.principal")
        if a.sw == "con":
            pag.evaluate("navigator.serviceWorker.ready.then(() => true)")
            pag.reload()
            pag.wait_for_selector("button.principal")
            if not pag.evaluate("!!navigator.serviceWorker.controller"):
                fallas.append("con SW: la pagina no quedo controlada por el service worker")
        pag.click("button.principal")
        pag.wait_for_selector("[data-testid=total-confort]")
        # todo enlace externo del DOM: host de la lista
        hrefs = pag.eval_on_selector_all("a[href]", "els => els.map(e => e.href)")
        for h in hrefs:
            u = urlparse(h)
            if u.netloc != propio and not any(u.hostname == d or u.hostname.endswith("." + d) for d in HOSTS_OK):
                fallas.append(f"enlace a host no permitido: {h}")
        if not any("booking.com" in h for h in hrefs):
            fallas.append("no hay boton Reservar hacia booking.com")
        antes = pag.url
        try:
            with ctx.expect_page(timeout=5000) as nueva:
                pag.locator("a.reservar").first.click()
            destino = nueva.value.url
        except Exception as e:  # sin pagina nueva = el boton navego el propio sitio o no hizo nada
            destino = ""
            fallas.append(f"Reservar no abrio una pestaña nueva: {e}"[:150])
        if pag.url != antes:
            fallas.append(f"el sitio navego a si mismo: {antes} -> {pag.url}")
        ext = [u for u in capturadas if "booking.com" in urlparse(u).netloc]
        u = urlparse(ext[0] if ext else destino)  # la salida cancelada queda en la lista: es el destino real
        if not (u.hostname or "").endswith("booking.com"):
            fallas.append(f"Reservar no llego a booking.com: {destino or ext}")
        q = parse_qs(u.query)
        if not (q.get("checkin") and q.get("checkout")):
            fallas.append(f"Reservar perdio las fechas: {u.query}")
        nav.close()
    print(f"humo ({a.sw} service worker) en {a.url}: salidas capturadas {len(capturadas)}, fallas {len(fallas)}")
    for f in fallas:
        print("FALLA", f)
    sys.exit(1 if fallas else 0)


main()
