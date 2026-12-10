"""P14: un escritor y un solo pedidos. Uso: python -X utf8 tools/escritor.py [--tomar]
- evidencia/escritor.lock dice la rama actual (con --tomar se escribe; en la CI no existe y se saltea).
- A lo sumo 1 worktree con cambios sin commitear (el de esta sesion).
- Existe docs/pedidos.md, es el unico archivo de pedidos y cada pedido D tiene estado."""
import glob
import os
import re
import subprocess
import sys

raiz = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip()
os.chdir(raiz)
fallas = []


def git(*a, cwd=None):
    return subprocess.run(["git", *a], capture_output=True, text=True, encoding="utf-8", cwd=cwd).stdout


rama = git("rev-parse", "--abbrev-ref", "HEAD").strip()
lock = "evidencia/escritor.lock"
if "--tomar" in sys.argv:
    os.makedirs("evidencia", exist_ok=True)
    open(lock, "w", encoding="utf-8").write(rama)
if os.path.exists(lock):
    quien = open(lock, encoding="utf-8").read().strip()
    print(f"escritor.lock: {quien} / rama actual: {rama}")
    if quien != rama:
        fallas.append(f"el escritor registrado ({quien}) no es esta rama ({rama})")
else:
    print("escritor.lock: no existe (CI o PC sin sesion de escritura); se saltea")

sucios = []
for linea in git("worktree", "list", "--porcelain").split("\n"):
    if linea.startswith("worktree "):
        ruta = linea[9:]
        if os.path.isdir(ruta) and git("status", "--porcelain", "--untracked-files=no", cwd=ruta).strip():
            sucios.append(ruta)
print(f"worktrees con cambios sin commitear: {len(sucios)}")
if len(sucios) > 1:
    fallas.append(f"hay {len(sucios)} worktrees con cambios sin commitear")

if not os.path.exists("docs/pedidos.md"):
    fallas.append("falta docs/pedidos.md")
else:
    t = open("docs/pedidos.md", encoding="utf-8").read()
    filas = [l for l in t.split("\n") if re.match(r"\|\s*D\d+", l)]
    sin_estado = [l[:30] for l in filas if not re.search(r"\|\s*(abierto|en curso|hecho|descartado|esperando al dueño)[^|]*\|?\s*$", l, re.I)]
    print(f"pedidos D en docs/pedidos.md: {len(filas)}, sin estado valido: {len(sin_estado)}")
    if not filas or sin_estado:
        fallas.append(f"pedidos sin estado valido: {sin_estado}")
otros = [p for p in glob.glob("**/pedidos*.md", recursive=True) if "node_modules" not in p and p.replace("\\", "/") != "docs/pedidos.md"]
if otros:
    fallas.append(f"hay otros archivos de pedidos: {otros}")
for f in fallas:
    print("FALLA", f)
sys.exit(1 if fallas else 0)
