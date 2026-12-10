"""P15: cierre con evidencia (puerta LOCAL: la evidencia no se sube al repo publico).
Uso: python -X utf8 tools/cierre.py [evidencia/cierre.md]
- 0 lineas con «no verifique / sin verificar» que no lleven la etiqueta [imposible: motivo].
- La ultima corrida registrada de puerta.py (evidencia/bucle-estado.json) es del commit actual (huella == HEAD):
  una revision hecha sobre otro codigo no cuenta (E20)."""
import json
import os
import re
import subprocess
import sys

os.chdir(subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip())
ruta = sys.argv[1] if len(sys.argv) > 1 else "evidencia/cierre.md"
fallas = []
if not os.path.exists(ruta):
    fallas.append(f"no existe {ruta}: escribi la tabla de evidencia (skill cierre-con-evidencia)")
else:
    evitables = [l.strip()[:80] for l in open(ruta, encoding="utf-8") if re.search(r"(?i)no verifiqu|sin verificar", l) and "[imposible:" not in l]
    print(f"lineas «sin verificar» sin etiqueta [imposible: motivo]: {len(evitables)}")
    fallas += [f"sin verificar evitable: {l}" for l in evitables]
head = subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
estado = "evidencia/bucle-estado.json"
if os.path.exists(estado):
    hist = json.load(open(estado, encoding="utf-8")).get("historial", [])
    ultima = hist[-1]["huella"] if hist else None
    print(f"huella de la ultima corrida de la puerta: {str(ultima)[:10]} / HEAD: {head[:10]}")
    if ultima and not str(ultima).startswith(head[:10]) and not head.startswith(str(ultima)[:10]):
        fallas.append("la ultima corrida de la puerta es de otro commit: correla de nuevo sobre HEAD")
else:
    fallas.append(f"no existe {estado}: la puerta completa no corrio en esta PC")
for f in fallas:
    print("FALLA", f)
sys.exit(1 if fallas else 0)
