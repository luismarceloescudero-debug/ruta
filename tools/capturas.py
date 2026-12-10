"""Capturas para el visto bueno (H1): celular 390x844 y compu 1366x768, con el mapa ya dibujado.
Uso: python -X utf8 tools/capturas.py [--url URL] [--salida evidencia/capturas]  Avisa de errores de consola."""
import argparse
import os
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("--url", default=os.environ.get("RUTA_URL", "http://127.0.0.1:8787"))
ap.add_argument("--salida", default="evidencia/capturas")
a = ap.parse_args()
os.makedirs(a.salida, exist_ok=True)
errores = []
with sync_playwright() as p:
    nav = p.chromium.launch()
    for nombre, w, h, movil in (("celular-390x844", 390, 844, True), ("compu-1366x768", 1366, 768, False)):
        ctx = nav.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if movil else 1, is_mobile=movil, has_touch=movil)
        pag = ctx.new_page()
        pag.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
        pag.on("pageerror", lambda e: errores.append(str(e)))
        pag.goto(a.url)
        pag.wait_for_selector("[data-testid=total]")
        pag.wait_for_timeout(2500)  # el mapa carga en diferido
        pag.screenshot(path=f"{a.salida}/{nombre}.png", full_page=True)
        print("guardada", f"{a.salida}/{nombre}.png")
        ctx.close()
    nav.close()
print("errores de consola:", errores or "ninguno")
