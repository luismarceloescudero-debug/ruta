"""Capturas para el visto bueno (H1): celular 390x844 y compu 1366x768, tema claro y oscuro, portada en distintas horas/climas
y los 3 presupuestos ya armados. Uso: python -X utf8 tools/capturas.py [--url URL] [--salida evidencia/capturas]
Avisa de errores de consola."""
import argparse
import os
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("--url", default=os.environ.get("RUTA_URL", "http://127.0.0.1:8787"))
ap.add_argument("--salida", default="evidencia/capturas")
a = ap.parse_args()
os.makedirs(a.salida, exist_ok=True)
errores = []
CLIMA = {"despejado": "Despejado", "nublado": "Nublado", "lluvia": "Lluvia", "tormenta": "Tormenta"}


def cielo(pag, hora, clima):
    pag.evaluate("document.querySelector('.prueba').open = true")
    pag.click(f".prueba button[data-clima={clima}]")
    pag.evaluate("h => { const s = document.querySelector('#prueba-hora'); s.value = h; s.dispatchEvent(new Event('input')); }", hora)
    pag.evaluate("document.querySelector('.prueba').open = false")
    pag.wait_for_timeout(2300)


with sync_playwright() as p:
    nav = p.chromium.launch()
    for dev, w, h, movil in (("celular", 390, 844, True), ("compu", 1366, 768, False)):
        for tema in ("claro", "oscuro"):
            ctx = nav.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if movil else 1, is_mobile=movil, has_touch=movil)
            ctx.add_init_script(f"localStorage.setItem('ruta-tema', '{tema}')")
            pag = ctx.new_page()
            pag.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
            pag.on("pageerror", lambda e: errores.append(str(e)))
            pag.goto(a.url)
            pag.wait_for_selector(".portada")
            escenas = [(12, "despejado", "dia")] if tema == "claro" else [(23, "despejado", "noche-estrellada")]
            if dev == "compu":
                escenas += [(18.8, "lluvia", "atardecer-lluvia")] if tema == "claro" else [(21, "tormenta", "noche-tormenta")]
            else:
                escenas += [(6.3, "nublado", "amanecer-nublado")] if tema == "claro" else [(19, "tormenta", "atardecer-tormenta")]
            for hora, clima, nombre in escenas:
                cielo(pag, hora, clima)
                pag.screenshot(path=f"{a.salida}/{dev}-{tema}-portada-{nombre}.png")
            cielo(pag, 12 if tema == "claro" else 23, "despejado")
            pag.fill("#presupuesto", "1500000")
            pag.click("button.principal")
            pag.wait_for_selector("[data-testid=total-confort]")
            pag.wait_for_timeout(2500)
            pag.screenshot(path=f"{a.salida}/{dev}-{tema}-todo.png", full_page=True)
            print("ok", dev, tema)
            ctx.close()
    nav.close()
print("errores de consola:", errores or "ninguno")
