"""P09: celular a 390x844 con CPU 4x mas lenta y 4G lenta. Uso: python -X utf8 tests/e2e/celular.py [--url URL]
Falla si: LCP > 2500 ms, CLS > 0,1, algun elemento tocable mide menos de 44x44 px, o hay errores de consola.
(axe-core NO esta autorizado: la accesibilidad se cubre con el tamano tactil y los tests de la pagina.)"""
import argparse
import os
import sys

from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("--url", default=os.environ.get("RUTA_URL", "http://127.0.0.1:8787"))
a = ap.parse_args()
fallas, errores = [], []
JS_OBS = """() => new Promise(res => {
  const o = {lcp: 0, cls: 0};
  new PerformanceObserver(l => { for (const e of l.getEntries()) o.lcp = e.startTime; }).observe({type: 'largest-contentful-paint', buffered: true});
  new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) o.cls += e.value; }).observe({type: 'layout-shift', buffered: true});
  setTimeout(() => res(o), 2500);
})"""
CORRIDAS = 3  # el emulador de CPU lenta es ruidoso: se usa la MEDIANA de varias cargas, como en el torneo


def cargar(nav, a, ultima):
    """Una carga en celular lento. En la ultima tambien se arman los 3 presupuestos y se miden los botones."""
    ctx = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pag = ctx.new_page()
    pag.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
    pag.on("pageerror", lambda e: errores.append(str(e)))
    cdp = ctx.new_cdp_session(pag)
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    cdp.send("Network.enable")
    cdp.send("Network.emulateNetworkConditions", {"offline": False, "latency": 150, "downloadThroughput": 1.6 * 1024 * 1024 / 8, "uploadThroughput": 750 * 1024 / 8})
    pag.goto(a.url, wait_until="load")
    m = pag.evaluate(JS_OBS)
    chicos = []
    if ultima:
        pag.click("button.principal")
        pag.wait_for_selector("[data-testid=total-confort]")
        pag.evaluate("document.querySelectorAll('.desglose').forEach(d => { d.open = true; })")
        pag.wait_for_timeout(1500)
        chicos = pag.evaluate("""() => [...document.querySelectorAll('a[href], button, select, input, summary, [role=button]')]
          .filter(e => e.offsetParent !== null).map(e => ({t: e.tagName + (e.className ? '.' + e.className : ''), txt: (e.innerText || e.getAttribute('aria-label') || '').slice(0, 20), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height)}))
          .filter(x => x.w < 44 || x.h < 44)""")
    ctx.close()
    return m, chicos


with sync_playwright() as p:
    nav = p.chromium.launch()
    medidas = []
    for i in range(CORRIDAS):
        m, chicos = cargar(nav, a, i == CORRIDAS - 1)
        medidas.append(m)
    nav.close()
lcps = sorted(x["lcp"] for x in medidas)
m = {"lcp": lcps[len(lcps) // 2], "cls": max(x["cls"] for x in medidas)}
print("LCP de cada corrida:", ", ".join(f"{x:.0f}" for x in lcps), "ms")
print(f"LCP mediana {m['lcp']:.0f} ms (tope 2500) | CLS {m['cls']:.3f} (tope 0,1) | tactiles chicos {len(chicos)} | errores de consola {len(errores)}")
if m["lcp"] > 2500:
    fallas.append("LCP pasa el tope")
if m["cls"] > 0.1:
    fallas.append("CLS pasa el tope")
for c in chicos:
    fallas.append(f"tactil chico {c['w']}x{c['h']}: {c['t']} '{c['txt']}'")
fallas += [f"error de consola: {e}"[:140] for e in errores]
for f in fallas:
    print("FALLA", f)
sys.exit(1 if fallas else 0)
