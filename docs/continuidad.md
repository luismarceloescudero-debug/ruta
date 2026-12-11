# Continuidad: RUTA (app nueva que reemplaza a ruta-2027)

Tope: 20 KB (puerta P13). Si se pasa, se resume; no se agranda. Pedidos del dueño: `docs/pedidos.md` (único archivo).

## Estado al 10/12/2026 (noche)

- **Fase T (torneo): HECHA.** Resultado en `docs/03-resultado-torneo.md`. Gana por la regla el **candidato 1 (JS con módulos ES + PWA,
  sin build)**: 9,33 contra 7,22 (Rust/WASM) y 6,83 (TS+Preact). Los tres dan 0 diferencias en 10.012 casos y las 3 cifras de control.
  Contra c2 es empate técnico (depende de UNA muestra). **El dueño decide**: c1 (regla) o c2. Los perdedores siguen en `torneo/`
  (no se borran hasta su OK).
- **Fase 0 (esqueleto): HECHA. App completa PUBLICADA el 10/12/2026** (commit publico d86d665, rama de trabajo `worktree-dibujo-ruta`
  010f119): el dueño vio las capturas y dijo «Sí, publicá». Portada de un valle entre dos montañas (ruta en perspectiva, dos
  autos, cadena de montañas al fondo con sol y luna que salen y se ponen detrás), cielo por hora y clima, formulario (origen,
  país→región→provincia con Argentina y 5 limítrofes, horas de manejo, personas, presupuesto, calendario de rango), motor
  `src/presupuesto.js` (3 niveles, tarifas SUPUESTAS de demostración), resultados con rango y mapa, tema claro/oscuro.
  Puertas: 20 de 24 verdes; rojas P08 (se cierra al desplegar), P15 (cierre), P18 (Semgrep sin ficha) y P19 (solo la historia vieja
  de la rama; 0 fallas en el clon publico). P09: LCP mediana 1,5–2,2 s con la PC cargada (tope 2,5 s): variable.
- **Mapa: HOY es una línea recta estimada sobre fondo liso, NO un mapa real (D15).** Para calles y ruta por camino hace falta
  decisión del dueño. Recomendado: base PMTiles de OpenStreetMap recortada a Argentina y limítrofes (funciona sin internet,
  descarga única de tamaño NO verificado) alojada en R2 de Cloudflare + ruta por camino con OpenRouteService (cuenta gratis,
  límite diario NO verificado hoy) llamada desde el Worker para no exponer la clave. Alternativa rápida: servicios públicos de
  rutas y teselas (sin cuenta, pero solo con internet y con uso justo, no pensados para una app pública). `src/mapa.js` ya tiene
  `estiloMapa()` como único punto donde enchufar las teselas.
- **Clima en vivo y ubicación real (D16): sin hacer.** `src/clima.js` ya recibe `{hora, clima}`; falta la fuente externa y su ficha.
- **Repo público CREADO** (10/12/2026): https://github.com/luismarceloescudero-debug/ruta (MIT). Se subió la rama limpia `publicar`
  como `main` (autor noreply; P19 en verde sobre ese clon: 0 correos personales, 0 nombre propio, 0 textos de datos reales).
  La rama `worktree-fase-t-0` conserva la historia vieja con el correo del dueño: **NO subirla ni subir la etiqueta `inicio-fase-t`**.
  **EN VIVO desde el 10/12/2026: https://ruta.mescudero.workers.dev** (secretos de Cloudflare cargados por el dueño; variable
  `RUTA_URL` del repo). La CI pasa entera: puertas → deploy con `--var COMMIT:<sha>` → `version.py` y `humo.py` contra lo vivo.
  Ojo: Cloudflare da 403 al cliente por defecto de Python (por eso `version.py` se identifica). El token vence el 10/12/2027.
  Para sumar cambios al repo público: clon limpio (`git clone --no-tags`), copiar los archivos, commit con identidad noreply.

## Fase 1 (presupuesto completo): HECHA EN LOCAL, falta visto bueno (10/12/2026)

Rama `claude/fase-1-presupuesto-7274a1` (base `f5bea7d`). Spec: `docs/specs/fase-1-presupuesto.md` (F1-F13). Agrega vehículo con
consumo (`src/tarifas.js`), temporada por noche, inflación como fila propia (`src/inflacion.js`), probabilidad de entrar
(`src/riesgo.js`), aviso de cotización vieja (`src/cotizacion.js`) y datos reales del BCRA (`tools/traer_datos.py`). Sin vehículo ni
fecha da los mismos importes de la fase 0. Oráculo y cifras de control exactas. **PUBLICADA el 10/12/2026** (commit público 7b45d7e). **Fase 1b (feriados y Semana Santa)**: hecha en local en la misma rama
(`docs/specs/fase-1b-feriados.md`, `src/feriados.js`, `tools/traer_feriados.py`, `public/datos/feriados.json` de ArgentinaDatos); sin lista
para un año = aviso en pantalla, no inventa. Falta visto bueno del dueño (capturas en `evidencia/f1/*semana-santa*`) y publicar. Sin
hacer: precios reales (combustible, alojamiento), feriados provinciales y de otros países.

## Fase 3 (lugares): HECHA en local, publicada con el visto bueno del dueño del 11/12/2026

Pantalla **Lugares** (botón en la barra): pestañas **Lugares** (con nombre) y **Para investigar** (pistas: reels, reseñas, cualquier enlace https
o una nota); niveles región → provincia (si algún lugar la trae) → tipo, migas de pan, botón **Solo Tips** (D4, D6); «Ya lo investigué» pasa una
pista a lugar; agregar pista a mano; cargar un archivo `.json` (forma de ruta-2027 o `{fuente, nivel, lugares}`), todo en `localStorage` y sin red.
Código: `src/catalogo.js` (modelo, importador sin pérdida, árbol), `src/lugares.js` + `src/lugares-edicion.js` + `src/lugares.css`; spec
`docs/specs/fase-3-lugares.md` (L1 a L16); importador `node tools/importar-lugares.mjs privado/datos-reales/d1-lugares.json --esperar 79`
(79 de 79, 0 descartados; P03 lo usa). Capturas: `python -X utf8 tools/capturas_lugares.py --url <url> [--real privado/catalogo-real.json]`.
Decisión del dueño: los reels **no son lugares**; los lugares reales vendrán de **OpenStreetMap** (D17, fase propia, 418 MB, ODbL) y falta
ponerle nombre a las 79 pistas (D18: leer la base D1 o exportar la colección). Color por rol y contrastes ≥ 4,5 medidos.
**Fase 3b (11/12): colección de Instagram del dueño importada.** `src/instagram.js` + `tools/importar-instagram.mjs privado/instagram-export`
(escribe `privado/catalogo-instagram.json`; en la app: Lugares → «Cargar un archivo de lugares»). Resultado con el export real: 452 reels en las
colecciones Escapadas / Para viajar / Excursiones / Restobar → **449 pistas** (3 repetidas, 0 descartadas); 84 con precio entendido; **175 quedan
«Para revisar»** (tipo o región sin regla). La colección «Comidas» (334) NO se importó por defecto (puede ser de recetas): `--colecciones "…,Comidas"`.
Límite honesto: tipo y región son aproximados (reglas por palabras); falta editarlos desde la pantalla (D19).
**Cómo volver atrás:** código = revertir el commit de la fase 3b en el repo público (`git revert <sha>`); datos = borrar `privado/catalogo-instagram.json`,
`privado/instagram-export/` y la clave `ruta.catalogo.v1` (o tocar «Volver a los de demostración»). Si se quiere otro criterio: cambiar las reglas de
`src/instagram.js` y volver a correr el importador; las pruebas `tests/unit/instagram.test.mjs` fijan lo que debe seguir pasando.
Pendiente de la fase 3: P15 (`evidencia/cierre.md` y corrida completa de `puerta.py`), P18 (Semgrep sin autorizar), recolector OpenStreetMap (D17).
Choca con otras fases en: `index.html`, `src/main.js` (barra Armar/Lugares), `src/enlaces.js` (`safeUrl(u, null)`).

## Dónde está el código (rama `worktree-fase-t-0`, worktree `.claude/worktrees/fase-t-0`)

| Qué | Dónde |
|---|---|
| App | `index.html`, `src/` (núcleo `nucleo.js` con JSDoc y `tsc --checkJs`), `public/` (datos inventados, service worker) |
| Worker y CI | `worker/index.js` (`/version`, CSP), `wrangler.toml`, `.github/workflows/ci.yml` (puertas, deploy, pruebas en vivo, rollback) |
| Torneo | `torneo/c1-js`, `torneo/c2-ts`, `torneo/c3-wasm`, `torneo/compartido` |
| Oráculo y comparador | `tools/oraculo.py`, `tools/generar_casos.py`, `tools/comparar.mjs <datos> --harness src/harness.mjs` |
| Puertas | `puerta.json`; herramientas en `tools/` (`entorno.py`, `datos-reales.mjs`, `prohibidos.mjs`, `sembrar.mjs`, `lint-enlaces.mjs`, `tamanos.mjs`, `tope_docs.py`, `escritor.py`, `cierre.py`, `fichas.mjs`, `delegado.py`, `nada_privado.py`, `carga-manual.mjs`) y `tests/` |
| Capturas | `python -X utf8 tools/capturas.py` (guarda en `evidencia/capturas/`, ignorada por git) |
| Fichas / pedidos | `docs/fichas.md` (7 paquetes npm, target wasm32, wrangler solo en la CI), `docs/pedidos.md` |

## Lo que falta (en este orden)

1. **El dueño**: ver las capturas (celular y compu) y dar el visto bueno (H1); elegir c1 o c2.
2. **El dueño hace la guía parte A** (token de Cloudflare y los dos secretos en el repo ya creado).
3. Con el token: CI despliega a `*.workers.dev`; verificar P07 y P08 contra la URL real (`RUTA_URL`); después dominio (guía parte B).
4. P18: pedir ficha de Semgrep al dueño (o dejar la puerta en rojo con motivo). P09: axe-core y Lighthouse no están autorizados.
5. Fase 1 en adelante (datos reales con fuente y nivel; P21 y P22 hoy marcadas «NO APLICA» en `puerta.json`).
6. Si queda uso: verificar lo pendiente de `docs/02` (manual PDF del BCRA, dataset de combustible, términos de Google Maps) y leer
   la base D1 en solo lectura.

## Topes y uso

Frenar si 5 h ≥ 70 %, semanal ≥ 60 %, o `puerta.py` devuelve 2, 4 o 5 (con 3, revertir el último commit). Cierre de esta tanda:
5 h ~10 %, semanal 38 %.

## Sin verificar

Pesos de Flutter y Compose web (descartados en papel `[imposible: sin F7]`); tamaño del recorte PMTiles (binario no descargado, F4);
límites gratis de Cloudflare y de la CI; que Cloudflare acepte `.com.ar` en el plan gratis; política actual de teselas de OSM;
licencia de los precios de combustible; licencia de Atkinson Hyperlegible; el celular real del dueño (modelo no informado).
