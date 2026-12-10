"""Oraculo de plata exacta de RUTA: las mismas cuentas con fracciones (sin coma flotante).

Uso: python tools/oraculo.py casos.json resultados.json   (solo libreria estandar)

Cada caso: {"id", "fn", "args"}. Devuelve {"id", "ok": valor} o {"id", "error": codigo}.
Plata en CENTAVOS enteros; el redondeo es .5 hacia arriba y se hace UNA sola vez, al final.
Diferencia con el oraculo de ruta-2027: un dato malo (moneda, rubro u origen desconocido,
centavos no enteros o negativos) da ERROR con codigo; jamas se devuelve el valor tal cual (E05).
"""
import json
import sys
from fractions import Fraction as F

MONEDAS = ("ARS", "USD", "CLP", "BRL")  # BRL: el oraculo es la especificacion; los candidatos la agregan en el encargo del torneo

# Incertidumbre por rubro y origen (fraccion del valor de la fila). Un par que no esta aca es error.
INCERT = {
    "nafta": {"supuesto": ".2", "oficial": ".05", "web": ".1", "manual": ".1"},
    "gasoil": {"supuesto": ".2", "oficial": ".05", "web": ".1", "manual": ".1"},
    "inflacion": {"supuesto": ".5", "publicado": ".3"},
    "peajes": {"manual": ".1", "supuesto": ".3"},
    "cruce de frontera": {"supuesto": ".2"},
    "micro": {"supuesto": ".25"},
    "avion": {"supuesto": ".35"},
    "alojamiento": {"cotizacion": ".05", "web": ".15", "guardado": ".25", "ia": ".25", "supuesto": ".4", "manual": ".1"},
    "noches de paso": {"supuesto": ".4"},
    "comida": {"supuesto": ".25", "manual": ".1"},
    "actividades": {"guardado": ".2", "web": ".15", "supuesto": ".3", "manual": ".1"},
}


class Malo(Exception):
    pass


def cent(x):
    """Redondeo .5 hacia arriba de una fraccion de centavos a centavos enteros."""
    return int((F(x) + F(1, 2)) // 1)


def centavos_ok(c):
    if isinstance(c, bool) or not isinstance(c, int) or c < 0:
        raise Malo("centavos_invalidos")
    return c


def cotizacion(cot, moneda):
    if moneda not in MONEDAS:
        raise Malo("moneda_desconocida")
    if moneda == "ARS":
        return F(1)
    c = cot.get(moneda) if isinstance(cot, dict) else None
    if not c:
        raise Malo("cotizacion_faltante")
    try:
        v = F(str(c["valor"]))
    except Exception:
        raise Malo("cotizacion_invalida")
    if v <= 0:
        raise Malo("cotizacion_invalida")
    return v


def total(filas):
    return sum(centavos_ok(f["centavos"]) for f in filas)


def rango(filas):
    mn = pr = mx = F(0)
    for f in filas:
        c = centavos_ok(f["centavos"])
        tabla = INCERT.get(f["rubro"])
        if tabla is None or f["origen"] not in tabla:
            raise Malo("rubro_origen_desconocido")
        p = F(tabla[f["origen"]])
        if f["origen"] == "guardado" and f.get("sem") == "rojo":
            p = max(p, F(".4"))
        mn += c * (1 - p)
        pr += c
        mx += c * (1 + p)
    return {"min": cent(mn), "prob": cent(pr), "max": cent(mx)}


def a_moneda(centavos, de, a, cot):
    c = centavos_ok(centavos)
    return cent(c * cotizacion(cot, de) / cotizacion(cot, a))


def correr(caso):
    fn, a = caso["fn"], caso["args"]
    if fn == "total":
        return total(a[0])
    if fn == "rango":
        return rango(a[0])
    if fn == "aMoneda":
        return a_moneda(a[0], a[1], a[2], a[3])
    raise ValueError(fn)


def resolver(casos):
    out = []
    for c in casos:
        try:
            out.append({"id": c["id"], "ok": correr(c)})
        except Malo as e:
            out.append({"id": c["id"], "error": str(e)})
    return out


if __name__ == "__main__":
    casos = json.load(open(sys.argv[1], encoding="utf-8"))
    json.dump(resolver(casos), open(sys.argv[2], "w", encoding="utf-8"))
