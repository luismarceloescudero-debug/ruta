#!/usr/bin/env python3
"""puerta.py: la puerta unica de «lista para publicar» y los topes del bucle.

Una corrida = una iteracion del bucle. Lee `puerta.json`, corre cada puerta automatica, mira el visto bueno
humano y devuelve un codigo de salida que dice que hacer. Solo libreria estandar (Windows, Python 3.12).

Codigos de salida:
  0 LISTA              todas las puertas verdes (incluido el visto bueno del dueño): se puede publicar
  1 FALTAN_PUERTAS     hay puertas rojas: arreglar UNA y volver a correr
  2 TOPE_ITERACIONES   se gastaron las iteraciones permitidas: parar y avisar al dueño
  3 RETROCESO          una puerta que ya andaba dejo de andar: revertir el ultimo cambio
  4 ATASCADO           el mismo conjunto de puertas rojas N veces seguidas: cambiar de enfoque o parar
  5 PAUSA_POR_USO      el uso del plan supera el tope: pausar hasta la renovacion
  6 CONFIG_INVALIDA    `puerta.json` mal armado (nunca se da por bueno algo que no se pudo leer)
"""
import argparse
import json
import os
import subprocess
import sys
import time
from pathlib import Path

LISTA, FALTAN, TOPE, RETROCESO, ATASCADO, PAUSA, CONFIG = 0, 1, 2, 3, 4, 5, 6
NOMBRES = {0: "LISTA", 1: "FALTAN_PUERTAS", 2: "TOPE_ITERACIONES", 3: "RETROCESO",
           4: "ATASCADO", 5: "PAUSA_POR_USO", 6: "CONFIG_INVALIDA"}
TOPES_POR_DEFECTO = {"iteraciones": 12, "uso_5h": 70, "uso_semanal": 60,
                     "iguales_seguidas": 2, "segundos_por_puerta": 900}


def leer_json(ruta, defecto=None):
    try:
        return json.loads(Path(ruta).read_text(encoding="utf-8"))
    except FileNotFoundError:
        return defecto
    except (OSError, ValueError) as e:
        raise ValueError(f"no se pudo leer {ruta}: {e}")


def huella_actual(carpeta):
    """Identifica el estado del codigo: el commit actual. Sin git devuelve 'sin-git'."""
    try:
        r = subprocess.run(["git", "rev-parse", "HEAD"], cwd=carpeta, capture_output=True, text=True,
                           encoding="utf-8", errors="replace", timeout=20)
        return r.stdout.strip() if r.returncode == 0 and r.stdout.strip() else "sin-git"
    except (OSError, subprocess.SubprocessError):
        return "sin-git"


def validar(cfg):
    if not isinstance(cfg, dict) or not isinstance(cfg.get("puertas"), list) or not cfg["puertas"]:
        raise ValueError("puerta.json necesita una lista `puertas` con al menos una puerta")
    vistos = set()
    for p in cfg["puertas"]:
        pid = p.get("id")
        if not pid or pid in vistos:
            raise ValueError(f"puerta sin id o con id repetido: {pid!r}")
        vistos.add(pid)
        tipo = p.get("tipo", "auto")
        if tipo not in ("auto", "humano"):
            raise ValueError(f"{pid}: tipo debe ser auto o humano")
        if tipo == "auto" and not p.get("plantilla") and not p.get("cmd"):
            raise ValueError(f"{pid}: una puerta automatica necesita `cmd`")
        if tipo == "humano" and not p.get("archivo"):
            raise ValueError(f"{pid}: una puerta humana necesita `archivo` con el visto bueno")
    if not any(p.get("tipo", "auto") == "humano" for p in cfg["puertas"]):
        raise ValueError("falta una puerta humana: lo visible siempre lo aprueba el dueño")


def correr_auto(p, carpeta, segundos):
    """Corre el comando de una puerta. Cualquier cosa rara cuenta como ROJO, nunca como verde."""
    if p.get("plantilla"):
        return False, "PLANTILLA SIN COMPLETAR: poné el comando real (una puerta de mentira no vale)"
    env = dict(os.environ, PYTHONUTF8="1", PYTHONIOENCODING="utf-8")
    t0 = time.time()
    try:
        r = subprocess.run(p["cmd"], shell=True, cwd=carpeta, capture_output=True, text=True,
                           encoding="utf-8", errors="replace", timeout=segundos, env=env)
    except subprocess.TimeoutExpired:
        return False, f"TIMEOUT a los {segundos} s"
    except OSError as e:
        return False, f"no se pudo ejecutar: {e}"
    cola = "\n".join((r.stdout + "\n" + r.stderr).strip().splitlines()[-6:])
    esperado = p.get("salida", 0)
    ok = r.returncode == esperado
    return ok, f"salida {r.returncode} (esperada {esperado}) en {time.time() - t0:.1f} s\n{cola}"


def correr_humana(p, carpeta, huella):
    """El visto bueno vale solo para el commit que el dueño vio. Si el codigo cambio, hay que pedirlo de nuevo."""
    try:
        vb = leer_json(Path(carpeta) / p["archivo"])
    except ValueError as e:
        return False, str(e)
    if not vb:
        return False, f"falta {p['archivo']}: mostrale las capturas al dueño y anotá su OK ahi"
    if vb.get("huella") != huella:
        return False, f"el visto bueno es de otro codigo ({vb.get('huella')!r}); ahora es {huella!r}: pedilo de nuevo"
    if not vb.get("quien"):
        return False, "el visto bueno no dice quien lo dio"
    return True, f"visto bueno de {vb['quien']} ({vb.get('fecha', 's/f')})"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--carpeta", default=".", help="raiz del proyecto (donde esta puerta.json)")
    ap.add_argument("--config", default="puerta.json")
    ap.add_argument("--estado", default="evidencia/bucle-estado.json")
    ap.add_argument("--uso-5h", type=float, help="% usado del limite de 5 horas (de get_usage)")
    ap.add_argument("--uso-semanal", type=float, help="% usado del limite semanal (de get_usage)")
    ap.add_argument("--solo", help="correr una sola puerta (lazo corto); no cuenta como iteracion")
    ap.add_argument("--reiniciar", action="store_true", help="borrar el estado del bucle")
    ap.add_argument("--json", action="store_true", help="salida en JSON")
    a = ap.parse_args(argv)

    carpeta = Path(a.carpeta).resolve()
    try:
        cfg = leer_json(carpeta / a.config)
        if cfg is None:
            raise ValueError(f"no existe {a.config}")
        validar(cfg)
    except ValueError as e:
        print(f"{NOMBRES[CONFIG]}: {e}", file=sys.stderr)
        return CONFIG
    topes = dict(TOPES_POR_DEFECTO, **cfg.get("topes", {}))
    ruta_estado = carpeta / a.estado
    if a.reiniciar and ruta_estado.exists():
        ruta_estado.unlink()
    try:
        estado = leer_json(ruta_estado, {"iteracion": 0, "mejor": [], "historial": []})
    except ValueError as e:
        print(f"{NOMBRES[CONFIG]}: {e}", file=sys.stderr)
        return CONFIG

    huella = huella_actual(carpeta)
    puertas = cfg["puertas"]
    if a.solo:
        puertas = [p for p in puertas if p["id"] == a.solo]
        if not puertas:
            print(f"{NOMBRES[CONFIG]}: no hay puerta {a.solo}", file=sys.stderr)
            return CONFIG
    else:
        # topes que cortan ANTES de gastar una corrida
        if (a.uso_5h is not None and a.uso_5h >= topes["uso_5h"]) or \
           (a.uso_semanal is not None and a.uso_semanal >= topes["uso_semanal"]):
            print(f"{NOMBRES[PAUSA]}: uso 5h={a.uso_5h} semanal={a.uso_semanal} "
                  f"(topes {topes['uso_5h']}/{topes['uso_semanal']}). Dejá el estado escrito y pausá.")
            return PAUSA
        if estado["iteracion"] >= topes["iteraciones"]:
            print(f"{NOMBRES[TOPE]}: ya se hicieron {estado['iteracion']} iteraciones (tope {topes['iteraciones']}). "
                  "Parar y avisar al dueño con la lista de puertas rojas.")
            return TOPE

    resultados = []
    for p in puertas:
        if p.get("tipo", "auto") == "humano":
            ok, nota = correr_humana(p, carpeta, huella)
        else:
            ok, nota = correr_auto(p, carpeta, p.get("segundos", topes["segundos_por_puerta"]))
        resultados.append({"id": p["id"], "nombre": p.get("nombre", ""), "ok": ok, "nota": nota,
                           "errores": p.get("errores", [])})

    pasan = sorted(r["id"] for r in resultados if r["ok"])
    fallan = sorted(r["id"] for r in resultados if not r["ok"])

    if a.solo:
        codigo = LISTA if not fallan else FALTAN
    else:
        estado["iteracion"] += 1
        mejor = set(estado["mejor"])
        retrocedieron = sorted(mejor - set(pasan))
        previos = [h["fallan"] for h in estado["historial"][-(topes["iguales_seguidas"] - 1):]] \
            if topes["iguales_seguidas"] > 1 else []
        atascado = len(previos) == topes["iguales_seguidas"] - 1 and all(x == fallan for x in previos)
        if not fallan:
            codigo = LISTA
        elif retrocedieron:
            codigo = RETROCESO
        elif atascado:
            codigo = ATASCADO
        else:
            codigo = FALTAN
        if codigo != RETROCESO:
            estado["mejor"] = sorted(mejor | set(pasan))
        estado["historial"].append({"it": estado["iteracion"], "huella": huella, "pasan": pasan,
                                    "fallan": fallan, "codigo": NOMBRES[codigo]})
        ruta_estado.parent.mkdir(parents=True, exist_ok=True)
        ruta_estado.write_text(json.dumps(estado, ensure_ascii=False, indent=1), encoding="utf-8")

    if a.json:
        print(json.dumps({"codigo": NOMBRES[codigo], "iteracion": estado["iteracion"], "huella": huella,
                          "resultados": resultados}, ensure_ascii=False, indent=1))
    else:
        print(f"== Puerta ({'solo ' + a.solo if a.solo else 'iteracion ' + str(estado['iteracion'])}) "
              f"huella {huella[:10]} ==")
        for r in resultados:
            print(f"[{'OK ' if r['ok'] else 'ROJO'}] {r['id']:<5} {r['nombre']}")
            if not r["ok"]:
                for linea in r["nota"].splitlines():
                    print(f"        {linea}")
        print(f"-> {NOMBRES[codigo]} ({len(pasan)} verdes, {len(fallan)} rojas)")
        if codigo == RETROCESO:
            print("   Retrocedieron: " + ", ".join(retrocedieron) + ". Revertí el ultimo cambio antes de seguir.")
        if codigo == ATASCADO:
            print("   Mismas puertas rojas varias veces seguidas: cambiá de enfoque o parás y avisás.")
    return codigo


if __name__ == "__main__":
    sys.exit(main())
