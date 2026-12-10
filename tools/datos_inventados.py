"""Genera los datos INVENTADOS del repo publico (misma forma que los reales de privado/).
Uso: python -X utf8 tools/datos_inventados.py <carpeta-salida>
Nada de aca es un dato real del dueño: nombres, precios y rutas son de ejemplo."""
import json
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from oraculo import rango  # noqa: E402

salida = sys.argv[1]
os.makedirs(salida, exist_ok=True)
r = random.Random(7)


def ruta(id_, nombre, pts):
    out = []
    for a, b in zip(pts, pts[1:]):
        for i in range(12):
            t = i / 12
            out.append([round(a[0] + (b[0] - a[0]) * t + r.uniform(-.01, .01), 5),
                        round(a[1] + (b[1] - a[1]) * t + r.uniform(-.01, .01), 5)])
    out.append(list(pts[-1]))
    return {"id": id_, "nombre": nombre, "geom": out}


rutas = [
    ruta("mza-sr", "Mendoza a San Rafael", [(-32.89, -68.84), (-33.45, -68.50), (-34.00, -68.40), (-34.62, -68.33)]),
    ruta("cba-vgb", "Cordoba a Villa General Belgrano", [(-31.42, -64.18), (-31.80, -64.30), (-32.02, -64.56), (-31.98, -64.56)]),
    ruta("bsas-tandil", "Buenos Aires a Tandil", [(-34.60, -58.38), (-35.40, -59.00), (-36.50, -59.40), (-37.32, -59.13)]),
]


def f(n, rb, o, c, sem="amarillo"):
    return {"nombre": n, "rubro": rb, "origen": o, "sem": sem, "centavos": c}


esc = [
    {"id": "sierras", "nombre": "Sierras de ejemplo", "destino": "Villa General Belgrano, Cordoba", "ruta": "cba-vgb",
     "fecha": "2027-01-08", "noches": 4, "personas": 2,
     "filas": [f("Nafta ida y vuelta", "nafta", "web", 5400000), f("Hospedaje 4 noches", "alojamiento", "guardado", 32000000),
               f("Comidas", "comida", "supuesto", 24000000), f("Cerveceria", "actividades", "supuesto", 2500000),
               f("Peaje", "peajes", "manual", 1200000)], "tope": None},
    {"id": "costa", "nombre": "Costa de ejemplo", "destino": "Tandil, Buenos Aires", "ruta": "bsas-tandil",
     "fecha": "2027-01-15", "noches": 3, "personas": 3,
     "filas": [f("Nafta", "nafta", "supuesto", 9100000), f("Peajes", "peajes", "manual", 3300000),
               f("Cabana 3 noches", "alojamiento", "supuesto", 41000000, "rojo"), f("Comidas", "comida", "supuesto", 27000000),
               f("Excursion", "actividades", "web", 4500000), f("Cabalgata", "actividades", "guardado", 3800000, "rojo")],
     "tope": 50000000},
    {"id": "cuyo", "nombre": "Cuyo de ejemplo", "destino": "San Rafael, Mendoza", "ruta": "mza-sr",
     "fecha": "2027-02-05", "noches": 5, "personas": 2,
     "filas": [f("Combustible de ida y vuelta", "nafta", "web", 8800000), f("Combustible local", "nafta", "supuesto", 2400000),
               f("Hospedaje 5 noches", "alojamiento", "cotizacion", 39500000), f("Comidas", "comida", "supuesto", 31000000),
               f("Rafting", "actividades", "supuesto", 7200000), f("Bodega", "actividades", "web", 4100000),
               f("Merienda", "actividades", "supuesto", 1800000)], "tope": None},
]
for e in esc:
    e["esperado"] = rango(e["filas"])

cot = {"USD": {"valor": "1450.5", "fecha": "2026-12-10", "fuente": "dato de ejemplo"},
       "CLP": {"valor": "1.55", "fecha": "2026-12-10", "fuente": "dato de ejemplo"}}
json.dump(rutas, open(os.path.join(salida, "rutas.json"), "w", encoding="utf-8"), separators=(",", ":"))
json.dump(esc, open(os.path.join(salida, "escapadas.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump(cot, open(os.path.join(salida, "cotizaciones.json"), "w", encoding="utf-8"), indent=1)
print([(e["id"], e["esperado"]["prob"]) for e in esc])
