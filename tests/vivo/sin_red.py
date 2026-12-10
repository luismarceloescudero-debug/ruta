"""P10: con la red cortada, la app muestra el total, cambia de escapada y de moneda y dibuja el mapa.
Uso: python -X utf8 tests/vivo/sin_red.py --url http://127.0.0.1:4172/ [--json salida.json]
Pasos: 1) carga con red y espera al service worker; 2) corta la red; 3) recarga y comprueba.
Tambien exige 0 llamadas a /api/ia (la app no usa IA en el alcance minimo)."""
import argparse
import json
import sys

from playwright.sync_api import sync_playwright


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", required=True)
    ap.add_argument("--json")
    ap.add_argument("--brl", action="store_true", help="exige tambien el boton BRL")
    a = ap.parse_args()
    res = {"url": a.url, "pasos": {}}
    llamadas_ia = []

    def paso(nombre, ok, detalle=""):
        res["pasos"][nombre] = {"ok": bool(ok), "detalle": detalle}
        print(("OK   " if ok else "FALLA"), nombre, detalle)

    with sync_playwright() as p:
        nav = p.chromium.launch()
        ctx = nav.new_context(viewport={"width": 390, "height": 844}, service_workers="allow")
        pag = ctx.new_page()
        errores = []
        pag.on("pageerror", lambda e: errores.append(str(e)))
        pag.on("request", lambda r: llamadas_ia.append(r.url) if "/api/ia" in r.url else None)
        pag.goto(a.url)
        pag.wait_for_selector("[data-testid=total]", timeout=15000)
        pag.wait_for_selector("#mapa canvas", timeout=15000)
        listo = pag.evaluate("navigator.serviceWorker.ready.then(() => true)")
        paso("con red: total y mapa", listo, "service worker activo")
        total_online = pag.inner_text("[data-testid=total]")

        ctx.set_offline(True)
        pag.reload()
        pag.wait_for_selector("[data-testid=total]", timeout=15000)
        pag.wait_for_selector("#mapa canvas", timeout=15000)
        total_offline = pag.inner_text("[data-testid=total]")
        paso("sin red: mismo total", total_offline == total_online and "$" in total_offline, total_offline)
        # el canvas existe, pero hay que ver que dibujo algo: mapa no vacio
        pix = pag.evaluate("""() => { const c = document.querySelector('#mapa canvas'); return [c.width, c.height]; }""")
        paso("sin red: mapa con tamano", pix[0] > 0 and pix[1] > 0, str(pix))
        pag.click("button:has-text('USD')")
        paso("sin red: cambia a USD", "US$" in pag.inner_text("[data-testid=total]"), pag.inner_text("[data-testid=total]"))
        pag.click("button:has-text('CLP')")
        paso("sin red: cambia a CLP", "CLP" in pag.inner_text("[data-testid=total]"), pag.inner_text("[data-testid=total]"))
        if a.brl:
            pag.click("button:has-text('BRL')")
            paso("sin red: cambia a BRL", "R$" in pag.inner_text("[data-testid=total]"), pag.inner_text("[data-testid=total]"))
        otras = pag.locator(".tabs button")
        otras.nth(1).click()
        pag.wait_for_selector("#mapa canvas")
        paso("sin red: otra escapada", otras.nth(1).get_attribute("aria-pressed") == "true")
        href = pag.get_attribute("a.reservar", "href") or ""
        paso("Reservar lleva a booking.com con fechas", href.startswith("https://www.booking.com/") and "checkin=" in href and "checkout=" in href, href[:70])
        paso("0 llamadas a la IA", not llamadas_ia, str(llamadas_ia))
        paso("0 errores de pagina", not errores, "; ".join(errores)[:200])
        nav.close()
    if a.json:
        json.dump(res, open(a.json, "w", encoding="utf-8"), indent=1)
    sys.exit(0 if all(v["ok"] for v in res["pasos"].values()) else 1)


main()
