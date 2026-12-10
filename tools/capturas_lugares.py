"""Capturas y recorrido de la pantalla Lugares (fase 3): celular 390x844 y compu 1366x768, claro y oscuro.
Hace el recorrido de verdad (toques hasta una lista, pasar una pista a lugar, agregar una pista a mano, filtro Tips, cargar un archivo)
y avisa de errores de consola, scroll horizontal y botones menores a 44 px.
Uso: python -X utf8 tools/capturas_lugares.py --url http://127.0.0.1:8791 [--real privado/catalogo-real.json] [--salida evidencia/lugares]
Las capturas con datos reales (--real) quedan en evidencia/ (ignorado por git): no se suben."""
import argparse
import os
import re
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("--url", default=os.environ.get("RUTA_URL", "http://127.0.0.1:8787"))
ap.add_argument("--real", default="")
ap.add_argument("--salida", default="evidencia/lugares")
a = ap.parse_args()
os.makedirs(a.salida, exist_ok=True)
errores, avisos = [], []


def foto(pag, path):
    pag.wait_for_timeout(1000)  # deja terminar la animacion de entrada
    pag.screenshot(path=path, full_page=True)


def numero(pag, pestana):
    return int(re.search(r"\((\d+)\)", pag.inner_text(f".pestanas button:has-text('{pestana}')")).group(1))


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
            pag.click(".barra .ir >> text=Lugares")
            pag.wait_for_selector(".niveles")
            foto(pag, path=f"{a.salida}/{dev}-{tema}-1-lugares.png")
            pag.click(".pestanas button >> text=Para investigar")
            pag.wait_for_selector(".niveles")
            foto(pag, path=f"{a.salida}/{dev}-{tema}-2-pistas.png")
            toques = 0
            for etiqueta in ("Cuyo", "Mendoza", "Gastronomía"):  # donde -> provincia -> tipo: el camino mas largo
                pag.click(f".niveles .nivel:has(.nivel-nombre:text-is('{etiqueta}'))"); toques += 1
                if etiqueta == "Mendoza":
                    foto(pag, path=f"{a.salida}/{dev}-{tema}-2b-tipos.png")
            pag.wait_for_selector(".lista .lugar")
            print(dev, tema, "toques desde Lugares hasta la lista:", toques)
            if toques > 3:
                avisos.append(f"{dev} {tema}: {toques} toques")
            pag.click(".lugar[data-estado=pista] summary >> nth=0")
            pag.fill(".lugar[data-estado=pista] input[id^='n-'] >> nth=0", "Parrilla de prueba")
            foto(pag, path=f"{a.salida}/{dev}-{tema}-3-pista.png")
            antes = (numero(pag, "Lugares"), numero(pag, "Para investigar"))
            pag.click(".lugar[data-estado=pista] button >> text=Pasar a Lugares >> nth=0")
            despues = (numero(pag, "Lugares"), numero(pag, "Para investigar"))
            print(dev, tema, "pasar a lugar: (lugares, pistas)", antes, "->", despues)
            if despues != (antes[0] + 1, antes[1] - 1):
                avisos.append(f"{dev} {tema}: pasar a lugar no movio las cuentas {antes} {despues}")
            pag.click(".pestanas button:has-text('Lugares')")
            foto(pag, path=f"{a.salida}/{dev}-{tema}-4-lugares-con-nuevo.png")
            pag.click("summary >> text=Agregar una pista a mano")
            pag.fill("#p-enlace", "https://www.youtube.com/watch?v=PRUEBA")
            pag.fill("#p-nota", "reseña de un youtuber, a investigar")
            pag.fill("#p-precio", "$ 12.500 por persona")
            pag.click("button >> text=Guardar pista")
            pag.wait_for_selector(".niveles")
            print(dev, tema, "pistas despues de agregar a mano:", numero(pag, "Para investigar"))
            pag.click(".filtro")
            foto(pag, path=f"{a.salida}/{dev}-{tema}-5-tips.png")
            ancho = pag.evaluate("document.documentElement.scrollWidth")
            if ancho > w:
                avisos.append(f"{dev} {tema}: scroll horizontal {ancho} > {w}")
            chicos = pag.evaluate("""() => [...document.querySelectorAll('.vista-lugares button, .vista-lugares a, .vista-lugares input:not(.archivo), .vista-lugares select, .vista-lugares summary, .vista-lugares label.cta')]
                .filter(e => e.offsetParent !== null).filter(e => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map(e => e.textContent.trim().slice(0, 30))""")
            if chicos:
                avisos.append(f"{dev} {tema}: tactiles chicos {chicos}")
            if a.real and os.path.exists(a.real):
                pag.click(".filtro")  # saca el filtro de Tips
                pag.click("summary >> text=Cargar un archivo de lugares")
                pag.set_input_files("#archivo-lugares", a.real)
                pag.wait_for_selector(".resumen")
                print(dev, tema, pag.inner_text(".resumen"), "| pestanas:", pag.inner_text(".pestanas").replace("\n", " / "))
                pag.evaluate("window.scrollTo(0, 0)")
                foto(pag, path=f"{a.salida}/{dev}-{tema}-6-real.png")
            ctx.close()
    nav.close()
print("errores de consola:", errores or "ninguno")
print("avisos:", avisos or "ninguno")
