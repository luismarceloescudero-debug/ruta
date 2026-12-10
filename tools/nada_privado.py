"""P19: nada privado en el repo publico (ni en lo versionado ni en la historia).
Uso: python -X utf8 tools/nada_privado.py
Revisa: (1) privado/ ignorado; (2) ningun archivo de privado/ en git, nunca; (3) 0 secretos; (4) autores de commits
con correo noreply; (5) 0 rutas locales, correos ni nombres propios; (6) si existe privado/datos-reales, 0 coincidencias
con sus textos (nombres de gastos, codigos de publicaciones, precios y salidas) en lo versionado y en la historia.
En la CI (repo publico) privado/ no existe: el paso 6 se saltea y lo dice; el 1 a 5 corren siempre."""
import json
import os
import re
import subprocess
import sys

RAIZ = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, encoding="utf-8").stdout.strip()
os.chdir(RAIZ)
fallas = []


def git(*a):
    return subprocess.run(["git", *a], capture_output=True, text=True, encoding="utf-8", errors="replace").stdout


def falla(msg):
    fallas.append(msg)
    print("FALLA", msg)


# 1) privado/ ignorado
ign = open(".gitignore", encoding="utf-8").read().splitlines() if os.path.exists(".gitignore") else []
if "privado/" not in [l.strip() for l in ign]:
    falla(".gitignore no tiene la linea 'privado/'")

# 2) nada de privado/ en git, nunca
historia_rutas = set(git("log", "--all", "--name-only", "--format=").split("\n")) | set(git("ls-files").split("\n"))
malas = sorted(p for p in historia_rutas if p.startswith("privado/") or p.startswith("evidencia/"))
if malas:
    falla(f"archivos privados en git o en su historia: {malas[:5]}")

# Texto de todo lo versionado + historia (diffs). El repo es chico.
versionados = [p for p in git("ls-files").split("\n") if p and not p.endswith((".wasm", ".woff2", ".png", ".pmtiles", "package-lock.json", "Cargo.lock"))]
texto = {}
for p in versionados:
    try:
        texto[p] = open(p, encoding="utf-8").read()
    except (UnicodeDecodeError, FileNotFoundError):
        pass
historia = git("log", "--all", "-p", "--format=%an <%ae> %cn <%ce>", "--", ".", ":!package-lock.json", ":!*.wasm")
corpus = {**texto, "<historia de git>": historia}

# 3) secretos
SECRETOS = [r"gh[pousr]_[A-Za-z0-9]{30,}", r"AKIA[0-9A-Z]{16}", r"-----BEGIN [A-Z ]*PRIVATE KEY-----", r"sk-[A-Za-z0-9]{32,}",
            r"(?i)(api[_-]?key|secret|token|password)\s*[:=]\s*['\"][A-Za-z0-9_\-]{20,}['\"]", r"(?i)cloudflare_api_token\s*=\s*\S{20,}"]
for nombre, t in corpus.items():
    for pat in SECRETOS:
        m = re.search(pat, t)
        if m:
            falla(f"posible secreto en {nombre}: {m.group(0)[:12]}...")

# 4) autores: solo correo noreply
for linea in set(git("log", "--all", "--format=%an <%ae>|%cn <%ce>").split("\n")):
    for quien in linea.split("|"):
        if quien and not re.search(r"<[^>]*@users\.noreply\.github\.com>$", quien):
            falla(f"autor o committer con correo no noreply: {quien}")

# 5) rutas locales, correos y nombres propios
PERSONALES = [(r"[A-Za-z]:\\Users\\[A-Za-z]", "ruta local de Windows"), (r"/Users/[a-z]", "ruta local de Mac"), (r"(?i)Desktop[\\/]+ESCRITORIO", "ruta del escritorio"),
              (r"[\w.+-]+@(?!users\.noreply\.github\.com|example\.(com|org))[\w-]+\.[a-z]{2,}", "correo"), (r"\+54\s?9?\s?\d{2,4}[\s-]?\d{6,8}", "telefono")]
for nombre, t in corpus.items():
    t2 = t.replace("luismarceloescudero-debug", "")
    for pat, que in PERSONALES:
        m = re.search(pat, t2)
        if m:
            falla(f"{que} en {nombre}: {m.group(0)[:30]}")
    m = re.search(r"(?i)\b(escud" r"ero|marc" r"elo)\b", t2)  # patron partido: este archivo no debe contener el nombre que busca
    if m:
        falla(f"nombre propio en {nombre}: {m.group(0)}")

# 6) cruce con los datos reales del dueño (solo en su PC)
dr = "privado/datos-reales"
if os.path.isdir(dr):
    sens = set()
    for f in os.listdir(dr):
        if not f.endswith(".json") or f.startswith("estaciones"):
            continue
        d = json.load(open(os.path.join(dr, f), encoding="utf-8"))

        def rec(x, clave=""):
            if isinstance(x, dict):
                for k, v in x.items():
                    rec(v, k)
            elif isinstance(x, list):
                for v in x:
                    rec(v, clave)
            elif isinstance(x, str) and len(x) >= 6 and (clave in ("nombre", "presupuesto", "salida", "precio", "url", "contacto") or re.fullmatch(r"[A-Za-z0-9_-]{11}", x)):
                sens.add(x)
        rec(d)
    # Una palabra suelta («Comidas», «Rafting») es vocabulario comun, no un dato personal; los codigos de 11 caracteres si cuentan.
    sens = {s for s in sens if " " in s.strip() or (re.fullmatch(r"[A-Za-z0-9_-]{11}", s) and re.search(r"[A-Z]", s) and re.search(r"[a-z0-9]", s))}
    cuerpo = "\n".join(corpus.values())
    golpes = [s for s in sens if s in cuerpo]
    for s in golpes[:10]:
        falla(f"texto de los datos reales del dueño aparece en lo versionado: {s[:40]!r}")
    print(f"cruce con datos reales: {len(sens)} textos buscados, {len(golpes)} coincidencias")
else:
    print("cruce con datos reales: privado/datos-reales no existe aca (CI publica); se saltea este paso")

print(f"nada_privado: {len(versionados)} archivos y toda la historia revisados | fallas: {len(fallas)}")
sys.exit(1 if fallas else 0)
