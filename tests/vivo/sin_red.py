"""P10: con la red cortada, la app arma los 3 presupuestos, cambia de moneda y de destino, cruza una frontera, cambia de tema y dibuja el mapa.
Uso: python -X utf8 tests/vivo/sin_red.py --url http://127.0.0.1:8787 [--json salida.json]
Pasos: 1) carga con red, arma los presupuestos y espera al service worker; 2) corta la red; 3) recarga y repite.
Tambien exige 0 llamadas a /api/ia (la app no usa IA en el alcance minimo).
(Los prototipos de torneo/ tenian otra pantalla: esta prueba es de la app de la raiz.)"""
import argparse
import json
import sys

from playwright.sync_api import sync_playwright

IDS = ("economico", "medio", "confort")


def totales(pag):
    return [pag.inner_text(f"[data-testid=total-{i}]") for i in IDS]


def armar(pag):
    pag.wait_for_selector("button.principal", timeout=15000)
    pag.click("button.principal")
    pag.wait_for_selector("[data-testid=total-confort]", timeout=15000)
    pag.wait_for_selector("#mapa canvas", timeout=15000)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", required=True)
    ap.add_argument("--json")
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
        pag.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
        pag.on("request", lambda r: llamadas_ia.append(r.url) if "/api/ia" in r.url else None)
        pag.goto(a.url)
        armar(pag)
        listo = pag.evaluate("navigator.serviceWorker.ready.then(() => true)")
        online = totales(pag)
        paso("con red: 3 presupuestos y mapa", listo and all("$" in t for t in online), f"{online} service worker activo")

        ctx.set_offline(True)
        pag.reload()
        armar(pag)
        offline = totales(pag)
        paso("sin red: mismos 3 totales", offline == online, str(offline))
        n = [int("".join(c for c in t if c.isdigit())) for t in offline]
        paso("sin red: Economico < Medio < Confort", n[0] < n[1] < n[2], str(n))
        pix = pag.evaluate("() => { const c = document.querySelector('#mapa canvas'); return [c.width, c.height]; }")
        paso("sin red: mapa con tamano", pix[0] > 0 and pix[1] > 0, str(pix))
        pag.click(".monedas button:has-text('USD')")
        paso("sin red: cambia a USD", "US$" in pag.inner_text("[data-testid=total-medio]"), pag.inner_text("[data-testid=total-medio]"))
        pag.click(".monedas button:has-text('CLP')")
        paso("sin red: cambia a CLP", "CLP" in pag.inner_text("[data-testid=total-medio]"), pag.inner_text("[data-testid=total-medio]"))
        pag.click(".monedas button:has-text('ARS')")

        pag.select_option("#dest-pais", "cl")
        pag.select_option("#dest-region", "cl-centro")
        pag.select_option("#dest-lugar", "cl-santiago")
        pag.click("button.principal")
        pag.wait_for_selector(".resumen:has-text('Santiago')")
        paso("sin red: otro pais cobra cruce de frontera", "Cruce de frontera" in pag.evaluate("document.querySelector('.opciones').textContent"))
        href = pag.get_attribute("a.reservar", "href") or ""
        paso("Reservar lleva a booking.com con fechas", href.startswith("https://www.booking.com/") and "checkin=" in href and "checkout=" in href, href[:70])

        antes = pag.evaluate("document.documentElement.dataset.tema")
        pag.click("button.tema")
        despues = pag.evaluate("document.documentElement.dataset.tema")
        paso("cambia de tema claro/oscuro", antes != despues, f"{antes} -> {despues}")
        paso("0 llamadas a la IA", not llamadas_ia, str(llamadas_ia))
        paso("0 errores de pagina ni de consola", not errores, "; ".join(errores)[:200])
        nav.close()
    if a.json:
        json.dump(res, open(a.json, "w", encoding="utf-8"), indent=1)
    sys.exit(0 if all(v["ok"] for v in res["pasos"].values()) else 1)


main()
