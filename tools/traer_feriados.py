"""Trae los feriados nacionales de Argentina (ArgentinaDatos) y escribe public/datos/feriados.json.

Corre FUERA de la app. Pide el anio actual y los dos siguientes; los anios que la fuente todavia no publica (404) se omiten
y el motor avisa en pantalla, no inventa. Si no llega NINGUN anio o algo viene raro, no pisa el archivo y sale con codigo 1.
Fuente y licencia: docs/fichas.md. Uso: python -X utf8 tools/traer_feriados.py [--solo-verificar]
"""
import json
import sys
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "ruta-app-abierta (MIT; github.com/luismarceloescudero-debug/ruta)"}
URL = "https://api.argentinadatos.com/v1/feriados/{}"


def anio(a):
    try:
        with urllib.request.urlopen(urllib.request.Request(URL.format(a), headers=UA), timeout=30) as r:
            datos = json.load(r)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise
    if not isinstance(datos, list) or not datos:
        raise ValueError(f"{a}: respuesta vacia o rara")
    salida = []
    for x in datos:
        f = date.fromisoformat(x["fecha"])
        if f.year != a or not str(x["nombre"]).strip():
            raise ValueError(f"{a}: fila rara {x}")
        salida.append({"fecha": x["fecha"], "tipo": str(x.get("tipo", "")), "nombre": str(x["nombre"]).strip()})
    return sorted(salida, key=lambda s: s["fecha"])


def main():
    hoy = date.today()
    anios, feriados = [], []
    try:
        for a in range(hoy.year, hoy.year + 3):
            f = anio(a)
            if f is not None:
                anios.append(a)
                feriados += f
    except (OSError, ValueError, KeyError) as e:
        print(f"NO se actualizó nada: {type(e).__name__}: {e}", file=sys.stderr)
        return 1
    if not anios:
        print("NO se actualizó nada: la fuente no tiene ningún año", file=sys.stderr)
        return 1
    print(f"años con lista: {anios} | {len(feriados)} feriados")
    if "--solo-verificar" not in sys.argv:
        salida = {
            "fuente": "ArgentinaDatos, api.argentinadatos.com/v1/feriados (código MIT, repo enzonotario/argentinadatos.com)",
            "traido": hoy.isoformat(), "nivel": "publicado",
            "aviso": "Las fechas «trasladables» de años futuros son las de calendario: el Gobierno puede moverlas.",
            "anios": anios, "feriados": feriados,
        }
        (RAIZ / "public" / "datos" / "feriados.json").write_text(json.dumps(salida, ensure_ascii=False, indent=1) + "\n", encoding="utf8", newline="\n")
        print("escrito public/datos/feriados.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
