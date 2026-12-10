"""P13: tope de documentacion. Uso: python -X utf8 tools/tope_docs.py [--kb 20] [--pct 25] [--desde inicio-fase-t]
- docs/continuidad.md pesa <= kb KB.
- Los commits de la fase (desde la etiqueta) que tocan SOLO documentacion son <= pct % del total."""
import argparse
import os
import subprocess
import sys

ap = argparse.ArgumentParser()
ap.add_argument("--kb", type=float, default=20)
ap.add_argument("--pct", type=float, default=25)
ap.add_argument("--desde", default="inicio-fase-t")
a = ap.parse_args()
os.chdir(subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip())
fallas = []

if os.path.exists("docs/continuidad.md"):
    kb = os.path.getsize("docs/continuidad.md") / 1024
    print(f"docs/continuidad.md: {kb:.1f} KB (tope {a.kb})")
    if kb > a.kb:
        fallas.append("continuidad.md se paso del tope")

rango = f"{a.desde}..HEAD"
probe = subprocess.run(["git", "rev-parse", "--verify", "-q", a.desde], capture_output=True, text=True)
if probe.returncode != 0:
    print(f"no existe la etiqueta {a.desde}: se cuentan todos los commits")
    rango = "HEAD"
shas = subprocess.run(["git", "rev-list", rango], capture_output=True, text=True).stdout.split()
solo_docs = 0
for s in shas:
    archivos = [l for l in subprocess.run(["git", "show", "--name-only", "--format=", s], capture_output=True, text=True, encoding="utf-8").stdout.split("\n") if l]
    if archivos and all(f.startswith("docs/") or f.endswith(".md") for f in archivos):
        solo_docs += 1
pct = 100 * solo_docs / len(shas) if shas else 0
print(f"commits de la fase: {len(shas)}, solo documentacion: {solo_docs} ({pct:.0f} %, tope {a.pct} %)")
if pct > a.pct:
    fallas.append("demasiados commits de solo documentacion")
for f in fallas:
    print("FALLA", f)
sys.exit(1 if fallas else 0)
