"""Genera casos de prueba para el comparador: python tools/generar_casos.py N semilla salida.json
Mezcla casos buenos (varias formas de filas y cotizaciones) y malos (moneda, rubro u origen desconocido,
centavos negativos o con coma). Semilla fija: mismos casos siempre."""
import json
import random
import sys

sys.path.insert(0, __file__.rsplit("tools", 1)[0] + "tools")
from oraculo import INCERT  # noqa: E402


CON_BRL = "--brl" in sys.argv
if CON_BRL:
    sys.argv.remove("--brl")
MON = ["ARS", "USD", "CLP"] + (["BRL"] if CON_BRL else [])


def cot_azar(r):
    def dec():
        ent = r.choice([1, 2, 9, 120, 950, 1450, 1450, 3120])
        dec_n = r.randint(0, 6)
        return str(ent) if dec_n == 0 else f"{ent}.{r.randint(0, 10 ** dec_n - 1):0{dec_n}d}"
    c = {"USD": {"valor": dec(), "fecha": "2026-12-10", "fuente": "test"},
         "CLP": {"valor": "0." + f"{r.randint(1, 99999):05d}" if r.random() < .5 else dec(), "fecha": "2026-12-10", "fuente": "test"}}
    if CON_BRL:
        c["BRL"] = {"valor": dec(), "fecha": "2026-12-10", "fuente": "test"}
    return c


def fila_azar(r, malo):
    rubro = r.choice(list(INCERT))
    origen = r.choice(list(INCERT[rubro]))
    c = r.choice([0, r.randint(1, 999), r.randint(1000, 10 ** 8), r.randint(10 ** 8, 10 ** 12)])
    f = {"nombre": "x", "rubro": rubro, "origen": origen, "sem": r.choice(["verde", "amarillo", "rojo"]), "centavos": c}
    if malo == "rubro":
        f["rubro"] = r.choice(["hotel", "", "NAFTA"])
    elif malo == "origen":
        f["origen"] = r.choice(["rumor", "", "Web"])
    elif malo == "negativo":
        f["centavos"] = -r.randint(1, 10 ** 6)
    elif malo == "coma":
        f["centavos"] = r.randint(1, 10 ** 6) + 0.5
    return f


def main():
    n, semilla, salida = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    r = random.Random(semilla)
    casos = []
    for i in range(n):
        malo = r.choice(["rubro", "origen", "negativo", "coma"]) if r.random() < 0.08 else None
        k = r.random()
        if k < 0.35:
            filas = [fila_azar(r, malo if j == 0 else None) for j in range(r.randint(0, 14))]
            casos.append({"id": f"g{i}", "fn": "rango", "args": [filas]})
        elif k < 0.55:
            filas = [fila_azar(r, malo if j == 0 else None) for j in range(r.randint(0, 14))]
            casos.append({"id": f"g{i}", "fn": "total", "args": [filas]})
        else:
            de = r.choice(MON)
            a = r.choice(MON)
            if malo == "origen":
                a = r.choice(["EUR", "usd", ""])
            c = r.choice([0, r.randint(1, 99), r.randint(100, 10 ** 9), r.randint(10 ** 9, 10 ** 13)])
            if malo == "negativo":
                c = -c - 1
            if malo == "coma":
                c += 0.25
            cot = cot_azar(r)
            if malo == "rubro":
                cot.pop(r.choice(list(cot)))
            casos.append({"id": f"g{i}", "fn": "aMoneda", "args": [c, de, a, cot]})
    json.dump(casos, open(salida, "w", encoding="utf-8"))


main()
