"""P08: lo que esta en vivo es lo que esta en el repo. Uso: python -X utf8 tests/vivo/version.py [--url URL] [--esperado SHA]
GET <url>/version devuelve {"huella": "<sha>"}; tiene que ser igual a `git rev-parse HEAD` (o a --esperado).
URL por defecto: variable RUTA_URL o http://127.0.0.1:8787."""
import argparse
import json
import os
import subprocess
import sys
import urllib.request

ap = argparse.ArgumentParser()
ap.add_argument("--url", default=os.environ.get("RUTA_URL", "http://127.0.0.1:8787"))
ap.add_argument("--esperado")
a = ap.parse_args()
esperado = a.esperado or subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
try:
    # Cloudflare corta el cliente por defecto de Python (403): se identifica como lo que es
    pedido = urllib.request.Request(a.url.rstrip("/") + "/version", headers={"User-Agent": "ruta-prueba-en-vivo/1.0"})
    with urllib.request.urlopen(pedido, timeout=20) as r:
        vivo = json.load(r).get("huella")
except Exception as e:
    print(f"FALLA no se pudo leer {a.url}/version: {e}")
    sys.exit(1)
print(f"en vivo: {vivo} | repo: {esperado}")
if vivo != esperado:
    print("FALLA lo que esta en vivo no es el commit del repo")
    sys.exit(1)
print("version en vivo == HEAD")
