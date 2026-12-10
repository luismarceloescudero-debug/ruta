"""Genera public/datos/catalogo.json: lugares INVENTADOS de demostracion con la misma forma que los de ruta-2027
(tipo, region, precio en texto) mas provincia opcional. Nivel 'supuesto'. Uso: python -X utf8 tools/datos_catalogo_demo.py"""
import json
import pathlib

L = [
    ("gastronomia", "Cuyo", "Mendoza", "$11.400 menú de bodega"), ("gastronomia", "Cuyo", "Mendoza", "$6300 (según una reseña)"),
    ("gastronomia", "Cuyo", "San Juan", "$ 8.150 parrillada"), ("gastronomia", "Cuyo", None, "$ 14000."),
    ("alojamiento", "Cuyo", "Mendoza", "$31.000 cabaña para 2"), ("alojamiento", "Cuyo", "San Juan", "Desde $17.500"),
    ("alojamiento", "Cuyo", "Mendoza", ""), ("naturaleza", "Cuyo", "Mendoza", "$3.200 la entrada"),
    ("experiencia", "Cuyo", "Mendoza", "USD 70 en bici, USD 95 a caballo"), ("tip", "Cuyo", None, "conviene reservar con 15 días"),
    ("gastronomia", "Patagonia", "Neuquén", "$ 9.700 (según una reseña)"), ("gastronomia", "Patagonia", "Río Negro", "$12.800 trucha"),
    ("alojamiento", "Patagonia", "Neuquén", "USD 62 la noche con desayuno"), ("alojamiento", "Patagonia", "Río Negro", "$44.000 por persona"),
    ("naturaleza", "Patagonia", "Neuquén", "$2.800 el acceso al lago"), ("experiencia", "Patagonia", "Neuquén", "$68.000 travesía en kayak"),
    ("tip", "Patagonia", None, "desde $9.000 el combo de leña"), ("tip", "Patagonia", "Neuquén", "carga nafta antes de cruzar la cordillera"),
    ("gastronomia", "Noroeste", "Salta", "$7.900 empanadas y vino"), ("alojamiento", "Noroeste", "Salta", "Desde USD 40"),
    ("naturaleza", "Noroeste", "Jujuy", "$5.500 la entrada"), ("tip", "Noroeste", None, "salí temprano: la ruta es de cornisa"),
    ("alojamiento", "Chile", None, "CLP 52.000 la noche"), ("gastronomia", "Chile", None, "CLP 9.800 el almuerzo"),
    ("naturaleza", "Chile", None, "CLP 18.500 la entrada"), ("tip", "Chile", None, "vuelos desde USD 150, hostal desde CLP 24.000"),
    ("alojamiento", "Brasil", None, "USD 22 por persona"), ("tip", "Otro país", None, "desde USD 480"),
]
# Lugares con nombre (inventados): (nombre, enlace oficial)
NOMBRES = {
    4: ("Cabaña Los Álamos (demo)", "https://example.com/los-alamos"), 5: ("Posada del Sol (demo)", "https://example.com/posada-del-sol"),
    0: ("Bodega Piedra Azul (demo)", "https://example.com/piedra-azul"), 12: ("Hostería Lago Claro (demo)", "https://example.com/lago-claro"),
    18: ("Casa de Empanadas Norte (demo)", None), 22: ("Hostal Costa Chile (demo)", "https://example.com/costa-chile"),
}
ENLACES = {
    1: ["https://www.instagram.com/reel/DEMO0001/"], 2: ["https://www.youtube.com/watch?v=DEMO0002", "https://example.com/resena-parrilla"],
    3: ["https://www.instagram.com/reel/DEMO0003/"], 8: ["https://www.youtube.com/watch?v=DEMO0008"], 10: ["https://example.com/blog-patagonia"],
    13: ["https://www.instagram.com/reel/DEMO0013/"], 15: ["https://www.youtube.com/watch?v=DEMO0015"], 16: ["https://example.com/nota-lena"],
    19: ["https://www.youtube.com/watch?v=DEMO0019"], 20: ["https://www.instagram.com/reel/DEMO0020/"],
}
NOTAS = {2: "reseña de un youtuber: dicen que la carne es muy buena", 8: "lo vieron en un video, ver si hay que reservar", 15: "travesía de medio día, preguntar la época"}


def registro(i, t, r, p, pr):
    d = {"tipo": t, "region": r, **({"provincia": p} if p else {}), "precio": pr}
    if i in NOMBRES:
        d["nombre"] = NOMBRES[i][0]
        if NOMBRES[i][1]:
            d["enlaces"] = [NOMBRES[i][1]]
    elif i in ENLACES:
        d["enlaces"] = ENLACES[i]
    if i in NOTAS:
        d["nota"] = NOTAS[i]
    return d


dato = {
    "fuente": "demostración inventada, no es un lugar real",
    "nivel": "supuesto",
    "lugares": [registro(i, *x) for i, x in enumerate(L)],
}
destino = pathlib.Path(__file__).resolve().parent.parent / "public" / "datos" / "catalogo.json"
destino.write_text(json.dumps(dato, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
print(f"{destino.name}: {len(L)} lugares de demostración, {len(NOMBRES)} con nombre")
