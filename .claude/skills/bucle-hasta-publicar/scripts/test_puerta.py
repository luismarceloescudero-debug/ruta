"""Tests de puerta.py. Correr: python -X utf8 -m unittest test_puerta -v (desde esta carpeta)."""
import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

import puerta

PY = f'"{sys.executable}"'
CHK = "import os,sys; sys.exit(0 if os.path.exists(sys.argv[1]) else 1)"


class Base(unittest.TestCase):
    def setUp(self):
        self._t = tempfile.TemporaryDirectory()
        self.dir = Path(self._t.name)
        (self.dir / "chk.py").write_text(CHK, encoding="utf-8")

    def tearDown(self):
        self._t.cleanup()

    def cfg(self, puertas, topes=None):
        d = {"puertas": puertas}
        if topes:
            d["topes"] = topes
        (self.dir / "puerta.json").write_text(json.dumps(d), encoding="utf-8")

    def auto(self, pid, flag):
        return {"id": pid, "nombre": pid, "cmd": f"{PY} chk.py {flag}"}

    def humana(self):
        return {"id": "H1", "tipo": "humano", "archivo": "vb.json", "nombre": "visto bueno"}

    def visto_bueno(self, huella="sin-git"):
        (self.dir / "vb.json").write_text(json.dumps({"huella": huella, "quien": "dueño", "fecha": "hoy"}),
                                          encoding="utf-8")

    def flag(self, nombre, existe=True):
        f = self.dir / nombre
        if existe:
            f.write_text("x")
        elif f.exists():
            f.unlink()

    def correr(self, *extra):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            c = puerta.main(["--carpeta", str(self.dir), *extra])
        return c, out.getvalue() + err.getvalue()


class TestPuerta(Base):
    def test_todo_verde_y_visto_bueno_es_lista(self):
        self.cfg([self.auto("A", "a"), self.humana()])
        self.flag("a")
        self.visto_bueno()
        self.assertEqual(self.correr()[0], puerta.LISTA)

    def test_todo_verde_sin_visto_bueno_no_es_lista(self):
        self.cfg([self.auto("A", "a"), self.humana()])
        self.flag("a")
        c, salida = self.correr()
        self.assertEqual(c, puerta.FALTAN)
        self.assertIn("falta vb.json", salida)

    def test_visto_bueno_de_otro_codigo_no_vale(self):
        self.cfg([self.auto("A", "a"), self.humana()])
        self.flag("a")
        self.visto_bueno("abc123")
        c, salida = self.correr()
        self.assertEqual(c, puerta.FALTAN)
        self.assertIn("otro codigo", salida)

    def test_puerta_roja_faltan(self):
        self.cfg([self.auto("A", "a"), self.humana()])
        self.visto_bueno()
        self.assertEqual(self.correr()[0], puerta.FALTAN)

    def test_plantilla_nunca_pasa(self):
        self.cfg([{"id": "A", "nombre": "A", "plantilla": True}, self.humana()])
        self.visto_bueno()
        c, salida = self.correr()
        self.assertEqual(c, puerta.FALTAN)
        self.assertIn("PLANTILLA", salida)

    def test_comando_que_no_existe_es_rojo(self):
        self.cfg([{"id": "A", "cmd": "comando-que-no-existe-xyz"}, self.humana()])
        self.visto_bueno()
        self.assertEqual(self.correr()[0], puerta.FALTAN)

    def test_timeout_es_rojo(self):
        self.cfg([{"id": "A", "cmd": f'{PY} -c "import time; time.sleep(5)"', "segundos": 1}, self.humana()])
        self.visto_bueno()
        c, salida = self.correr()
        self.assertEqual(c, puerta.FALTAN)
        self.assertIn("TIMEOUT", salida)

    def test_atascado_a_la_segunda_con_las_mismas_rojas(self):
        self.cfg([self.auto("A", "a"), self.humana()])
        self.visto_bueno()
        self.assertEqual(self.correr()[0], puerta.FALTAN)
        self.assertEqual(self.correr()[0], puerta.ATASCADO)

    def test_progreso_no_es_atasco(self):
        self.cfg([self.auto("A", "a"), self.auto("B", "b"), self.humana()])
        self.visto_bueno()
        self.assertEqual(self.correr()[0], puerta.FALTAN)
        self.flag("a")
        self.assertEqual(self.correr()[0], puerta.FALTAN)  # ahora solo falta B: otra lista de rojas
        self.flag("b")
        self.assertEqual(self.correr()[0], puerta.LISTA)

    def test_retroceso_se_detecta_y_no_borra_lo_mejor(self):
        self.cfg([self.auto("A", "a"), self.auto("B", "b"), self.humana()])
        self.visto_bueno()
        self.flag("a")
        self.assertEqual(self.correr()[0], puerta.FALTAN)
        self.flag("a", existe=False)  # A andaba y deja de andar
        self.flag("b")
        c, salida = self.correr()
        self.assertEqual(c, puerta.RETROCESO)
        self.assertIn("A", salida)
        estado = json.loads((self.dir / "evidencia" / "bucle-estado.json").read_text(encoding="utf-8"))
        self.assertIn("A", estado["mejor"])
        self.assertNotIn("B", estado["mejor"])  # en un retroceso no se anota nada como logro

    def test_tope_de_iteraciones(self):
        self.cfg([self.auto("A", "a"), self.humana()], topes={"iteraciones": 2, "iguales_seguidas": 99})
        self.visto_bueno()
        self.assertEqual(self.correr()[0], puerta.FALTAN)
        self.assertEqual(self.correr()[0], puerta.FALTAN)
        self.assertEqual(self.correr()[0], puerta.TOPE)

    def test_pausa_por_uso_no_gasta_iteracion(self):
        self.cfg([self.auto("A", "a"), self.humana()])
        c, _ = self.correr("--uso-5h", "71")
        self.assertEqual(c, puerta.PAUSA)
        self.assertEqual(self.correr("--uso-semanal", "60")[0], puerta.PAUSA)
        self.assertFalse((self.dir / "evidencia" / "bucle-estado.json").exists())

    def test_solo_no_cuenta_iteracion(self):
        self.cfg([self.auto("A", "a"), self.humana()])
        self.assertEqual(self.correr("--solo", "A")[0], puerta.FALTAN)
        self.assertFalse((self.dir / "evidencia" / "bucle-estado.json").exists())

    def test_config_invalida(self):
        for malo in ({"puertas": []}, {"puertas": [{"id": "A"}]},
                     {"puertas": [self.auto("A", "a")]},  # sin puerta humana
                     {"puertas": [self.auto("A", "a"), self.auto("A", "b"), self.humana()]}):
            (self.dir / "puerta.json").write_text(json.dumps(malo), encoding="utf-8")
            self.assertEqual(self.correr()[0], puerta.CONFIG, malo)
        (self.dir / "puerta.json").write_text("{no es json", encoding="utf-8")
        self.assertEqual(self.correr()[0], puerta.CONFIG)

    def test_estado_roto_no_se_da_por_bueno(self):
        self.cfg([self.auto("A", "a"), self.humana()])
        (self.dir / "evidencia").mkdir()
        (self.dir / "evidencia" / "bucle-estado.json").write_text("basura", encoding="utf-8")
        self.assertEqual(self.correr()[0], puerta.CONFIG)

    def test_reiniciar_borra_el_estado(self):
        self.cfg([self.auto("A", "a"), self.humana()], topes={"iteraciones": 1})
        self.visto_bueno()
        self.assertEqual(self.correr()[0], puerta.FALTAN)
        self.assertEqual(self.correr()[0], puerta.TOPE)
        self.assertEqual(self.correr("--reiniciar")[0], puerta.FALTAN)


if __name__ == "__main__":
    unittest.main()
