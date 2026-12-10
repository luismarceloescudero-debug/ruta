"""P01 (parte 1): entorno Windows sano. Uso: python -X utf8 tools/entorno.py
- Python >= 3.12 y Node >= 22 (el nucleo usa bigint y los tests usan node:test).
- 0 archivos versionados con saltos CRLF en el indice (todo LF, regla del .gitattributes)."""
import os
import subprocess
import sys

fallas = []
if sys.version_info < (3, 12):
    fallas.append(f"Python {sys.version.split()[0]} < 3.12")
nodo = subprocess.run(["node", "--version"], capture_output=True, text=True, shell=(os.name == "nt")).stdout.strip()
try:
    if int(nodo.lstrip("v").split(".")[0]) < 22:
        fallas.append(f"Node {nodo} < 22")
except ValueError:
    fallas.append(f"no se pudo leer la version de Node: {nodo!r}")
eol = subprocess.run(["git", "ls-files", "--eol"], capture_output=True, text=True, encoding="utf-8").stdout.splitlines()
crlf = [l.split("\t")[-1] for l in eol if l.split()[0] in ("i/crlf", "i/mixed")]
print(f"python {sys.version.split()[0]} | node {nodo} | archivos con CRLF en el indice: {len(crlf)}")
fallas += [f"CRLF en el indice: {c}" for c in crlf[:10]]
for f in fallas:
    print("FALLA", f)
sys.exit(1 if fallas else 0)
