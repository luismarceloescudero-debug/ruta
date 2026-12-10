"""Trae cotizaciones (USD, CLP) e inflacion mensual del BCRA y escribe public/datos/cotizaciones.json e ipc.json.

Corre FUERA de la app (la app solo lee los archivos). Fuente y limites: docs/02-fuentes-verificadas.md y docs/fichas.md.
Uso: python -X utf8 tools/traer_datos.py [--solo-verificar]
Si el BCRA falla o responde algo raro NO se pisa ningun archivo: sale con codigo 1 y dice por que.
"""
import json
import sys
import urllib.request
from datetime import date
from decimal import Decimal, InvalidOperation
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "ruta-app-abierta (MIT; github.com/luismarceloescudero-debug/ruta)"}
URL_COT = "https://api.bcra.gob.ar/estadisticascambiarias/v1.0/Cotizaciones"
URL_VARS = "https://api.bcra.gob.ar/estadisticas/v4.0/monetarias"
FUENTE_COT = "BCRA, Estadísticas Cambiarias v1.0 (tipo de cotización, pesos por unidad)"
ID_IPC = 27  # «Inflación mensual», serie del BCRA que republica el INDEC


def pedir(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return json.load(r)


def decimal_texto(x):
    """Texto decimal sin ceros de mas ('1625.0000' -> '1625'), solo para valores positivos finitos."""
    d = Decimal(str(x))
    if not d.is_finite() or d <= 0:
        raise ValueError(f"valor no positivo: {x}")
    t = format(d.normalize(), "f")
    return t


def cotizaciones():
    r = pedir(URL_COT)["results"]
    fecha = r["fecha"]
    date.fromisoformat(fecha)
    por_moneda = {d["codigoMoneda"]: d for d in r["detalle"]}
    salida = {}
    for m in ("USD", "CLP"):
        if m not in por_moneda:
            raise ValueError(f"el BCRA no trae {m}")
        salida[m] = {"valor": decimal_texto(por_moneda[m]["tipoCotizacion"]), "fecha": fecha, "fuente": FUENTE_COT, "nivel": "publicado"}
    return salida


def ipc():
    for v in pedir(URL_VARS)["results"]:
        if v["idVariable"] == ID_IPC:
            fecha = v["ultFechaInformada"]
            date.fromisoformat(fecha)
            valor = decimal_texto(v["ultValorInformado"])
            if Decimal(valor) > 50:
                raise ValueError(f"IPC mensual absurdo: {valor}")
            return {"mensual": valor, "fecha": fecha, "traido": date.today().isoformat(),
                    "fuente": "BCRA, serie «Inflación mensual» (id 27), dato del INDEC, en % por mes", "nivel": "publicado"}
    raise ValueError("el BCRA no trae la variable 27")


def escribir(nombre, datos):
    (RAIZ / "public" / "datos" / nombre).write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf8", newline="\n")


def main():
    try:
        cot, inf = cotizaciones(), ipc()
    except (OSError, ValueError, KeyError, InvalidOperation) as e:
        print(f"NO se actualizó nada: {type(e).__name__}: {e}", file=sys.stderr)
        return 1
    print(f"USD {cot['USD']['valor']} | CLP {cot['CLP']['valor']} | cotización del {cot['USD']['fecha']} | IPC mensual {inf['mensual']} % al {inf['fecha']}")
    if "--solo-verificar" not in sys.argv:
        escribir("cotizaciones.json", cot)
        escribir("ipc.json", inf)
        print("escritos public/datos/cotizaciones.json y public/datos/ipc.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
