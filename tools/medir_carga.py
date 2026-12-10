"""Mide el tiempo hasta el primer uso y el peso, en celular simulado (390x844, CPU 4x mas lenta, red 4G lenta).
Uso: python -X utf8 tools/medir_carga.py --url http://127.0.0.1:4172/ [--n 5] [--json salida.json]
Reporta la MEDIANA de n corridas en frio: FCP, LCP, CLS, ms hasta que aparece el total, y el peso gzip -9
de lo que se pidio ANTES del total (inicial) y de todo lo pedido hasta que la red queda quieta (total).
No es Lighthouse (no esta autorizado instalarlo): mide lo mismo con las APIs del navegador."""
import argparse
import gzip
import json
import statistics
import sys

from playwright.sync_api import sync_playwright

INIT = """
window.__m = {lcp: 0, cls: 0, total: null};
new PerformanceObserver(l => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({type: 'largest-contentful-paint', buffered: true});
new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({type: 'layout-shift', buffered: true});
const mo = new MutationObserver(() => { if (window.__m.total === null && document.querySelector('[data-testid=total]')) { window.__m.total = performance.now(); } });
document.addEventListener('DOMContentLoaded', () => mo.observe(document.documentElement, {childList: true, subtree: true}));
"""


def una(p, url):
    nav = p.chromium.launch()
    ctx = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers="block")
    pag = ctx.new_page()
    cdp = ctx.new_cdp_session(pag)
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    cdp.send("Network.enable")
    cdp.send("Network.emulateNetworkConditions", {"offline": False, "latency": 150, "downloadThroughput": 1.6 * 1024 * 1024 / 8, "uploadThroughput": 750 * 1024 / 8})
    pag.add_init_script(INIT)
    cuerpos = []  # (momento, url, bytes gzip)
    t0 = {}

    def resp(r):
        try:
            cuerpos.append((r.url, len(gzip.compress(r.body(), 9))))
        except Exception:
            pass
    pag.on("response", resp)
    pag.goto(url, wait_until="commit")
    pag.wait_for_selector("[data-testid=total]", timeout=60000)
    ini = list(cuerpos)
    pag.wait_for_selector("#mapa canvas", timeout=60000)
    pag.wait_for_load_state("networkidle", timeout=60000)
    m = pag.evaluate("window.__m")
    fcp = pag.evaluate("(performance.getEntriesByName('first-contentful-paint')[0] || {startTime: 0}).startTime")
    mapa_ms = pag.evaluate("performance.now()")
    nav.close()
    return {"fcp": fcp, "lcp": m["lcp"], "cls": m["cls"], "total_ms": m["total"], "inicial_kb": sum(b for _, b in ini) / 1024,
            "total_kb": sum(b for _, b in cuerpos) / 1024, "mapa_ms": mapa_ms}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", required=True)
    ap.add_argument("--n", type=int, default=5)
    ap.add_argument("--json")
    a = ap.parse_args()
    with sync_playwright() as p:
        corridas = [una(p, a.url) for _ in range(a.n)]
    med = {k: round(statistics.median(c[k] for c in corridas), 3) for k in corridas[0]}
    print(json.dumps({"url": a.url, "n": a.n, "mediana": med}, indent=1))
    if a.json:
        json.dump({"url": a.url, "corridas": corridas, "mediana": med}, open(a.json, "w"), indent=1)
    sys.exit(0)


main()
