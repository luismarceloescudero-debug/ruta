"""P17: un commit hecho por un agente delegado solo toca los archivos de su lista.
Uso: python -X utf8 tools/delegado.py
Convencion: el mensaje del commit lleva una linea `Delegado-archivos: ruta1, ruta2/` (prefijos de carpeta valen).
Un commit sin esa linea no es delegado y no se controla. Sin commits delegados, la puerta pasa y lo dice."""
import os
import re
import subprocess
import sys

os.chdir(subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip())
fallas, delegados = [], 0
for sha in subprocess.run(["git", "rev-list", "HEAD"], capture_output=True, text=True).stdout.split():
    msg = subprocess.run(["git", "show", "-s", "--format=%B", sha], capture_output=True, text=True, encoding="utf-8").stdout
    m = re.search(r"^Delegado-archivos:\s*(.+)$", msg, re.M)
    if not m:
        continue
    delegados += 1
    lista = [x.strip() for x in m.group(1).split(",") if x.strip()]
    tocados = [l for l in subprocess.run(["git", "show", "--name-only", "--format=", sha], capture_output=True, text=True, encoding="utf-8").stdout.split("\n") if l]
    for f in tocados:
        if not any(f == p or f.startswith(p) for p in lista):
            fallas.append(f"{sha[:8]} toco {f}, fuera de su lista {lista}")
print(f"commits delegados: {delegados}" + (" (ninguno: la puerta pasa sin nada que controlar)" if not delegados else ""))
for f in fallas:
    print("FALLA", f)
sys.exit(1 if fallas else 0)
