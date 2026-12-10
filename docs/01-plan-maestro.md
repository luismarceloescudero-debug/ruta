# Plan maestro de la app nueva («RUTA»), que reemplaza a ruta-2027

*10/12/2026. Base: `00-diagnostico-errores-y-evolucion.md` (E01-E20), `ruta-2027/docs/specs/decision-nucleo.md`,
`plan-nucleo-rust.md`, `devolucion-5-12-plan.md` (D1-D10), los primeros 9 KB de `ruta-2027/docs/continuidad.md`,
`~/.claude/skills-directorio.md`, `~/.claude/errores-y-lecciones.md` y la estructura de `ruta-2027/privado/datos-reales/`
(solo agregados). Lo que dice «verificado» se leyó en el archivo o se midió con un script; lo demás dice «no verificado».*

## I. Decisiones y fichas del dueño (todas juntas, al principio, para que nada quede «no medido» por trámite)

La involución más cara de ruta-2027 fue decidir sin medir porque la ficha no llegaba (WASM y TypeScript). Por eso se piden
**todas de una vez**, antes del torneo. Mi recomendación va en la última columna.

| # | Qué | Costo US$ | Prueba de 1 día | Cómo deshacer | Recomiendo |
|---|---|---|---|---|---|
| F1 | Paquetes npm del torneo: `typescript` (Apache-2.0), `vite` (MIT), `preact` + `@preact/signals` (MIT), `fast-check` (MIT, ya usado en ruta-2027) | 0 | Prototipo del candidato 2 con su tope (sección C) | Borrar `node_modules` y revertir el commit del `package-lock.json` | Sí |
| F2 | `maplibre-gl` (BSD-3) y `pmtiles` (BSD-3, librería JS) | 0 | Mapa de la ruta Mendoza-San Rafael sin red en el prototipo | Ídem F1 | Sí |
| F3 | Target `wasm32-unknown-unknown` de Rust + `wasm-bindgen-cli` (MIT/Apache) | 0 | Prototipo del candidato 3 | `rustup target remove wasm32-unknown-unknown`; `cargo uninstall wasm-bindgen-cli` | Sí (solo para medir, Rust ya está) |
| F4 | Binario `pmtiles` (go-pmtiles, BSD-3) para recortar el mapa base de Argentina y Chile | 0 | Recortar la caja de las 4 rutas y medir MB por zoom | Borrar el `.exe` | Sí |
| F5 | Token de Cloudflare **acotado** (solo «Workers Scripts: Edit» de un Worker nuevo `ruta`) guardado como secreto de GitHub, para que la CI despliegue (ataja E02) | 0 (plan gratis; límites no verificados) | Desplegar la fase 0 y leer `/version` | Revocar el token en el panel de Cloudflare | Sí. Lo crea el dueño (paso a paso en la fase 0) |
| F6 | Repo nuevo **público y de código abierto** `luismarceloescudero-debug/ruta` (decisión del dueño 10/12; licencia MIT propuesta, a confirmar). **Todo lo que se sube es público para siempre**: el repo lleva solo datos inventados; `privado/` está en `.gitignore` y nunca se sube (puerta P19) | 0 (según la documentación de GitHub, los repos públicos no gastan minutos de CI; no verificado hoy) | Primer PR con la CI en verde | Archivar el repo (lo ya publicado puede haber sido copiado) | Sí |
| F7 | Flutter SDK y Kotlin (JDK + Android SDK + Gradle) | 0, pero varios GB de disco (no verificado cuánto) | Solo si pasan el descarte sin instalar (C.2) | Borrar las carpetas del SDK | **No por ahora**: el descarte en papel decide; si pasan, se pide de nuevo |
| F8 | Modelo de tu celular Android (para fijar «gama media» con tu equipo real) | 0 | Abrir la fase 0 en tu celular y cronometrar | — | Decímelo en una línea |
| F9 | Apagar ruta-2027 al final (fase 6) | 0 | Una semana usando solo la app nueva | La vieja sigue en su repo; se vuelve a desplegar | Lo decidís vos al final |
| F10 | Cuenta de Play Store | 25 (pago único; no verificado) | — | — | **No**: la PWA instalada alcanza para una persona |

Riesgos principales: (1) el mapa sin red pesa más de lo que entra en el celular (se mide en F4 antes de prometer nada);
(2) el servidor de demostración de OSRM es «best effort», sin garantía y prohíbe uso intenso
([política](https://github.com/Project-OSRM/osrm-backend/wiki/API%20Usage%20Policy)): la app pide la ruta **una vez** al
planear y la guarda; (3) el presupuesto de uso del plan Pro (cada fase tiene tope y el motor `puerta.py` frena solo).

## A. Qué es la app y qué NO es

**Es:** un planificador personal de viajes por ruta (Argentina, Patagonia, Chile) para **una sola persona**, en el celular
Android (PWA instalada) y en la compu (web), que **anda sin red** y da un **presupuesto exacto con rango** en pesos, con
dólares y pesos chilenos convertidos a la vista y la fecha de cada cotización.

**Dos requisitos del dueño (10/12), con puerta cada uno:**

1. **Con red y sin red, el mismo resultado.** Con red: ruta nueva de OSRM, cotizaciones al día y mapa que se actualiza. Sin
   red: lo último guardado, y la pantalla dice de cuándo es cada dato. Antes de un viaje hay un botón «Descargar esta zona para
   usar sin red» (mapa recortado + ruta + datos). Se prueba las dos formas: P10 corta la red y P07 prueba el sitio en vivo.
2. **Todo dato se puede escribir a mano.** Precio de combustible, cotización, precio de un alojamiento, una estación, un
   lugar: siempre hay un campo para cargarlo, queda marcado `manual` con su fecha, y **la app nunca depende de una fuente
   externa** para calcular. Los datos abiertos (por ejemplo precios de surtidor) son un extra que sugiere un valor; el dueño lo
   acepta o lo corrige. Así la licencia de esas fuentes deja de ser un bloqueo. Se prueba con P20: cada tipo de dato tiene su
   ruta de carga manual y el presupuesto da lo mismo con el dato manual o importado.

**No es:** una red social, un buscador con IA, un sistema multiusuario, una app nativa de tienda, ni un lector de Instagram.

**Alcance mínimo vendible** (lo que el dueño usa de verdad, mapeado a D1-D10):

| Pedido | Función en la app nueva | Fase | Qué se corta |
|---|---|---|---|
| D10 cálculos sin errores | Núcleo de cuentas puro, con oráculo exacto y cifras de control en la CI | 0-1 | — |
| D2 mapa en blanco; sin reels | Mapa MapLibre con la ruta guardada; puerta «0 mapas con 0 teselas» | 2 | Reels de la zona: fuera del presupuesto y de la app |
| D7 ruta sin errores | Ruta de OSRM guardada al planear; la distancia mostrada es la de la geometría guardada | 2 | Ruta recalculada en vivo |
| D1 «Sin Para tus fechas» | Planear muestra solo lo que el dueño pidió armar; no hay tarjetas automáticas | 1 | Recomendaciones automáticas |
| D3 tope de IA | **La app no usa IA en el alcance mínimo**; nada básico depende de red ni de IA | — | IA entera (vuelve, si vuelve, en un plan aparte) |
| D4 Tips ≈ Lugares | Tips pasa a ser un filtro de Lugares (en los datos reales hay **2 tips de 79 lugares**, verificado) | 3 | Pestaña Tips |
| D6 Lugares por niveles | Región → Provincia → Tipo → Actividades con tarjetas y migas | 3 | Itinerario por horas (pedía IA) |
| D7/D9 enlace a la publicación | Campo «Enlace de la publicación»; Reservar abre la publicación con fechas y personas; si no hay, búsqueda por coordenadas → localidad → provincia, diciendo cuál usó | 4 | «Buscar la publicación» por internet (Firecrawl) |
| D8 contacto | WhatsApp (con o sin número), Gmail, Instagram (perfil, texto copiado), Fuente | 4 | Mensaje enviado solo (nunca) |
| D5 favoritos | Presupuestos favoritos con fecha de precios y aviso si la cuenta cambió | 5 | Alertas de precio |

También se corta: login con GitHub (fue uno de los enlaces rotos de E01), envoltorio Expo de `movil/`, APK.

## B. Matriz error → control (cada error es una puerta con comando y umbral)

Los ID `Pnn` son las puertas de `puerta.json` (sección H). Todas corren con `python -X utf8 puerta.py`.

| Error | Puerta | Comando (código 0 = verde) | Umbral |
|---|---|---|---|
| E01 enlaces rotos con CI verde | P07 humo en vivo | `python tests/vivo/humo.py --url $URL --sw con` y `--sw sin` | 100 % de los botones externos llevan al host esperado (`booking.com`, `airbnb.com.ar`, `wa.me`, `mail.google.com`, `instagram.com`); 0 navegaciones al propio sitio |
| E02 lo vivo no es el repo | P08 versión en vivo | `python tests/vivo/version.py --url $URL` | `/version` == `git rev-parse HEAD`, y la CI despliega (nadie despliega a mano) |
| E03 datos inventados | P03 datos reales | `node tools/datos-reales.mjs privado/datos-reales` | carga 79 lugares, 1646 estaciones, 4 rutas, 3 escapadas; 0 filas descartadas sin aviso |
| E04 pesos con dólares | P02 oráculo | `node tools/comparar.mjs privado/datos-reales` | 0 diferencias sin explicar; cifras de control $2.510.646 / $3.038.391 / $2.045.832 exactas |
| E05 fallas en silencio | P04 datos malos visibles | `npm.cmd run test:malos` + `node tools/prohibidos.mjs src` | test «moneda desconocida = error» en rojo si se vuelve pesos; 0 apariciones de `\|\| 0`, `+v\|\|0`, `catch {}` vacío en `src/` |
| E06 tope de IA | P10 sin IA y sin red | `python tests/vivo/sin_red.py` | con la red cortada: presupuesto, mapa guardado y lugares andan; 0 llamadas a `/api/ia` |
| E07 interfaz rota en el celular | P09 celular + H1 | `npx lighthouse` (móvil) + `python tests/e2e/tactil.py` + `axe` | LCP ≤ 2500 ms, CLS ≤ 0,1, TBT ≤ 200 ms; 0 objetivos táctiles < 44×44 px; axe 0 «serious/critical»; números con `white-space:nowrap` |
| E08 «no verifiqué» | P15 cierre | `python tools/cierre.py evidencia/cierre.md` | 0 líneas «no verifiqué / sin verificar» sin la etiqueta `[imposible: motivo]` |
| E09 Windows | P01 entorno | `python tools/entorno.py` + `npm.cmd test` | toda la suite verde en esta PC; 0 archivos CRLF en git; 0 tests «ya fallaban» |
| E10 prueba que no prueba | P05 mutación | `node tools/sembrar.mjs` | ≥ 90 % de errores sembrados atrapados, con ≥ 30 sembrados |
| E11 pruebas que tocan la PC | P11 guardia | `python tests/e2e/guardia.py` | toda navegación externa queda capturada y cancelada (patrón de `ruta-2027/tests/e2e/acciones.py`, verificado); 0 `mailto:` reales |
| E12 varias sesiones escriben | P14 un escritor | `python tools/escritor.py` | `evidencia/escritor.lock` coincide con la rama actual; ≤ 1 worktree con cambios sin commitear |
| E13 instalar sin pedido | P16 fichas | `node tools/fichas.mjs` | cada dependencia de `package.json` y `Cargo.toml` tiene línea aprobada en `docs/fichas.md`; lockfile versionado |
| E14 delegado inventa | P17 delegado | `python tools/delegado.py --permitidos <lista>` | un commit delegado solo toca archivos de su lista y pasa la puerta completa |
| E15 más proceso que producto | P13 tope de docs | `python tools/tope_docs.py` | `docs/continuidad.md` ≤ 20 KB; docs ≤ 25 % de los commits de la fase |
| E16 el plan no cabe | (motor) | `puerta.py --uso-5h X --uso-semanal Y` | código 5 con 5 h ≥ 70 % o semanal ≥ 60 %; tope de iteraciones por fase |
| E17 archivo gigante | P12 módulos chicos | `node tools/tamanos.mjs src` | ningún archivo de `src/` > 300 líneas; peso inicial ≤ 120 KB gzip (mapa aparte, carga diferida) |
| E18 pedidos que vuelven | P14 | mismo `escritor.py` | un solo `docs/pedidos.md`; cada D tiene estado; 0 pedidos fuera de ese archivo |
| E19 interpretar lo ambiguo | H1 visto bueno | `evidencia/visto-bueno.json` | lo visible se aprueba con capturas 390×844 y 1366×768; vale solo para el commit visto |
| E20 revisar sin ejecutar | P15 | `cierre.py` exige `evidencia/ultima-puerta.json` | la huella de la última corrida de la puerta == HEAD; si no, la revisión no cuenta |

## C. Torneo de arquitecturas (ejecutable; la regla se escribe antes de medir)

### C.1 Qué se construye en cada candidato: el mismo prototipo vertical mínimo

Una sola pantalla: elegir una de las 3 escapadas, ver el total con rango y sus filas, cambiar ARS/USD/CLP, ver la ruta
Mendoza-San Rafael en el mapa **sin red**, y un botón «Reservar» que abre una publicación de Booking con fechas. Datos: forma
de `escapadas.json` y `rutas-osrm.json` (inventados en el repo, reales en `privado/`). No es la app: es la medida.

### C.2 Descarte sin instalar (eliminatorio, escrito antes)

| Candidato | Regla eliminatoria | Cómo se mide sin instalar |
|---|---|---|
| (6) Servidor (Python/Go/Rust) + cliente fino | El presupuesto debe salir **sin red** (regla del dueño) | Por definición falla si las cuentas están en el servidor. **Eliminado** como arquitectura de cuentas; sobrevive solo como sincronización (sección D) |
| (4) Dart/Flutter | Peso inicial web > 3× el tope de 120 KB gzip | Lighthouse sobre un «hola mundo» web publicado por el propio proyecto Flutter; sumar transferencias. No verificado hoy |
| (5) Kotlin Multiplatform (Compose) | Destino web estable para producción y peso > 3× el tope | Leer el estado oficial del destino web y medir una demo oficial con Lighthouse. No verificado hoy |

Si (4) o (5) pasan el descarte, se pide F7 y entran al torneo con el mismo tope.

### C.3 Candidatos que se construyen

1. **JS vanilla con módulos ES + PWA**, sin build, tipos con JSDoc sin comprobar. Base: lo que ruta-2027 hizo bien.
2. **TypeScript estricto + Preact + Signals + Vite**, local-first. Elijo Preact frente a Svelte y Solid por: JSX es lo que
   más código escrito tiene (menos riesgo de que el modelo invente sintaxis, cosa que pasa con las runas nuevas de Svelte 5);
   runtime chico (el proyecto dice unos pocos KB; se mide); TypeScript obliga a cubrir cada moneda con `switch` exhaustivo.
3. **Núcleo Rust → WASM** (el `rust/nucleo` que ya existe: fracciones `i128`, monedas `enum`, sin crates, verificado en la
   continuidad) + la UI del candidato 2.

### C.4 Qué se mide y cómo pesa

| Medida | Cómo | Peso |
|---|---|---|
| Exactitud | Comparador contra `oraculo.py` con las 3 cifras de control y 10.000 casos generados | **Eliminatoria**: ≠ 0 sin explicar = afuera |
| Sin red | Playwright con `context.set_offline(True)` tras la primera carga: total + mapa visible | **Eliminatoria** |
| Riesgo de que el modelo rompa algo al cambiar | 2 encargos idénticos a un agente barato (`Explore`/`lector-haiku` no: uno que escriba, con lista de archivos): «agregar BRL» y «el enlace de Booking pierde las fechas». Se cuenta: intentos hasta la puerta verde, puertas que retroceden, errores sembrados que sobreviven después del cambio | 30 |
| Tiempo hasta primer uso | Lighthouse móvil (perfil por defecto) mediana de 5, y cronómetro en el celular del dueño (F8) | 20 |
| Esfuerzo de agregar una moneda | Archivos y líneas tocadas en el encargo «agregar BRL», y si el compilador señala los sitios faltantes | 15 |
| Peso gzip | `gzip -9` del paquete inicial (sin el mapa) y del total | 15 |
| Esfuerzo de arreglar un enlace | Archivos y líneas del encargo del enlace | 10 |
| Costo de herramientas | Fichas nuevas + MB del toolchain + minutos de build en la CI | 10 |

Cada medida se normaliza 0-10 contra el mejor candidato. **Regla de decisión (fija antes de medir):** gana el de mayor
puntaje si supera al segundo por ≥ 10 %; si quedan a menos de 10 %, gana el que pide menos fichas y menos toolchain. El
candidato 3 solo gana si además suma ≤ 60 KB gzip sobre el 2 y no empeora el LCP (misma regla de `plan-nucleo-rust.md`).

**Topes por candidato:** 1 sesión, ≤ 25 % del límite de 5 h y ≤ 5 % del semanal (se lee `get_usage` antes y después y se
anota en `evidencia/uso.csv`); máx. 3 intentos por medida. Pasado el tope, la medida queda «no medida» **y ese candidato
pierde esa columna** (no se espera ni se extiende). Orden: 2 → 1 → 3 (si el 2 ya gana con margen en todo, el 3 igual se mide
porque F3 ya está aprobada y es barato).

**Mi prior:** gana el **2 (TypeScript + Preact)**. Razón: lo que falló en ruta-2027 fue integración y cambios que rompían
otras partes de un archivo de 298 KB; los tipos estrictos y los módulos chicos atacan eso, y el modelo conoce bien JSX. El 1
empata en peso pero pierde en «riesgo al cambiar»; el 3 no aporta exactitud (Rust y JS ya dieron igual en 10.640 casos) y
suma build. **Lo decide la medición, no este párrafo.**

## D. Arquitectura recomendada (con el prior; se ajusta al ganador)

| Capa | Decisión | Por qué / límite |
|---|---|---|
| Núcleo de cuentas | `src/nucleo/` en TS puro, sin DOM: plata en **centavos enteros** (`bigint` para productos con cotización, redondeo una sola vez al final), monedas como unión cerrada `'ARS'\|'USD'\|'CLP'`, cotización `{valor, fecha, fuente}`. Dato malo = `Resultado` con error, que la pantalla muestra («dato sin moneda») | Ataja E04, E05. El oráculo Python y el comparador quedan en la CI |
| Datos | IndexedDB (sin librería, un módulo `almacen.ts` < 150 líneas) con esquema versionado y migraciones testeadas; exportar/importar JSON | Única fuente de verdad en cada dispositivo |
| Sincronización | Worker nuevo `ruta` en Cloudflare con D1: registro de cambios por entidad con `actualizado_en` y «gana el último» por campo; el cliente sube y baja cuando hay red. Auth: una clave larga por dispositivo, pegada una vez (QR de la compu al celular) | Una persona, dos dispositivos: no hace falta OAuth (el login de GitHub fue una falla de E01) |
| Sin red | Service worker **propio y chico** (≤ 80 líneas) con lista blanca: solo cachea el shell, los datos estáticos y el mapa; **nunca** intercepta navegaciones a `/ir`, Booking, Airbnb ni rutas del Worker | La causa de E01 fue `sw.js:45-53` interceptando rutas (diagnóstico). Puerta P07 con y sin SW |
| Mapas | MapLibre GL JS (BSD-3) cargado en diferido + mapa base vectorial de Protomaps en **PMTiles** (software BSD-3, datos ODbL con atribución a OpenStreetMap) recortado a la caja del viaje con `pmtiles extract --maxzoom` y guardado en Cache Storage | El tamaño crece ~×2 por nivel de zoom ([docs](https://docs.protomaps.com/basemaps/downloads)); se mide en F4 antes de fijar el zoom. **No** se usan las teselas de openstreetmap.org sin red (su política no admite descarga masiva; no verificado el texto exacto hoy) |
| Ruteo | OSRM del servidor de demostración (FOSSGIS) **una vez por plan**, guardando geometría, km y duración; Valhalla propio: no (exige servidor) | Demo sin garantía y sin uso intenso ([fuente](https://github.com/Project-OSRM/osrm-backend/wiki/API%20Usage%20Policy)). Sin red se usa lo guardado |
| Estaciones | Extracto OSM por Overpass (ODbL), una consulta por región, versionado con fecha | El extracto actual cubre lat -42,2 a -32,5 y lon -72,6 a -66,5 (verificado): **deja afuera** Esquel, Comodoro y todo el sur. Fase 2 lo extiende |
| Seguridad | `safeUrl()` y `esc()` como únicos caminos (regla de lint propia), CSP estricta sin `unsafe-inline`, claves solo en el Worker, Semgrep con las reglas de `ruta-2027/.semgrep/reglas.yml` adaptadas | Datos personales nunca en URL ni en el repo |
| Despliegue | GitHub Actions: puerta completa → `wrangler deploy` con el token acotado (F5) → `version.py` y `humo.py` contra lo vivo. Si lo vivo falla, la CI vuelve al despliegue anterior | Ataja E02. Nadie despliega a mano |

## E. Análisis de datos y cálculo (herramientas de desarrollo, no del sitio)

| Herramienta | Para qué | Costo de entrada | Ficha |
|---|---|---|---|
| Python 3.12 `fractions` + `sqlite3` | Oráculo exacto y tabla de diferencias (ya probado en ruta-2027) | 0, instalado | No |
| fast-check (MIT) | Propiedades en TS: total = suma de filas, min ≤ prob ≤ max, sin `NaN` ni negativos | Ya usado | En F1 |
| Sembrador propio (`mutar-nucleo.mjs` adaptado) | Mutación del núcleo; dio 20 de 20 en ruta-2027 | 0 | No. Stryker (Apache-2.0) solo si el propio no llega a 30 sembrados |
| Playwright (Python, ya instalado: verificado `import playwright`) | Humo en vivo, sin red, capturas, guardia de salidas | 0 | No |
| Lighthouse (Apache-2.0) y axe-core (MPL-2.0) | LCP/CLS/TBT y accesibilidad (ya en la CI de ruta-2027, verificado en `tests.yml`) | `npx` en la CI | Ya usadas; confirmar |
| Semgrep | Reglas de seguridad propias | Ya en la CI de ruta-2027 | Ya usada |
| DuckDB / Polars / numpy | **No.** Los datos son chicos (1646 estaciones, 79 lugares, 30 filas de escapadas, verificado): `sqlite3` y `statistics` alcanzan | — | No se piden |

**Cálculos que valen la pena** (cada uno con su test y su fila en el oráculo):

1. **Costo de combustible por tramo:** km de la geometría guardada × consumo del vehículo (L/100 km, lo carga el dueño) ×
   precio por litro de la provincia del tramo. Fuente candidata: precios en surtidor de la Secretaría de Energía en datos
   abiertos (no verificado: licencia, frecuencia y formato). Sin dato fresco: rango con la fecha del último.
2. **Tiempo de manejo:** duración de OSRM × factor por tipo de camino (ripio más lento) + paradas cada 2 h. El factor sale
   del dueño, no se inventa.
3. **Huecos sin estación:** tramos de la ruta con más de N km sin estación a menos de M km (ya existe `huecosSinEstacion`,
   verificado en la continuidad); en la app nueva, aviso «cargá nafta en X» con la autonomía del vehículo.
4. **Rango con incertidumbre:** en las escapadas reales, **23 de 30 filas son «supuesto»** y 4 «web» (verificado). El rango
   se arma por fila (min/prob/max) y la pantalla dice cuántas filas son supuestos. En desarrollo, un Monte Carlo con
   `random` de Python (semilla fija) comprueba que el rango de la app contiene el P10-P90.
5. **IPC:** factor por mes desde la serie oficial; nunca inventa un mes faltante (devuelve error visible).
6. **Cotizaciones:** cada una con fecha y fuente; vencida > 7 días = aviso en pantalla. Fuente a fijar en la fase 1.

## F. Diseño moderno

- **Sistema:** tokens en `src/ui/tokens.css` (OKLCH), claro y oscuro con `prefers-color-scheme` + selector manual;
  tipografía Atkinson Hyperlegible (ya en `ruta-2027/fonts`, verificado; licencia OFL, no verificada en el archivo) para
  texto y cifras con `font-variant-numeric: tabular-nums` y `white-space: nowrap` (el «10» partido de E07); tarjetas con
  una cifra grande, rango debajo y semáforo con texto (nunca solo color); mapa con estilo Protomaps claro/oscuro acorde.
- **Criterios medibles (puerta P09):** contraste texto ≥ 4,5:1 y componentes ≥ 3:1 (axe); objetivos táctiles ≥ 44×44 px
  (script que recorre todos los `button, a, input`); LCP ≤ 2,5 s y CLS ≤ 0,1 en Lighthouse móvil; `prefers-reduced-motion`
  respetado; nada se superpone a 390 px (captura + `scrollWidth ≤ 390`).
- **Skills y cuándo:** `impeccable` al principio de la fase 0 para escribir `DESIGN.md` y los tokens; `prototype` antes de
  D6 (niveles de Lugares) y D5 (favoritos), con capturas antes de construir (E19); `dataviz` para la barra de rango del
  presupuesto; `apple-design` como revisión de cada pantalla nueva; `capturas` en cada cambio visible, siempre antes de
  pedir el visto bueno.

## G. Fases (esqueleto andante primero; ninguna fase baja una puerta)

Regla de trinquete: `puerta.py` guarda las puertas que ya pasaron (`mejor`) y devuelve **3 RETROCESO** si una se cae; eso
se revierte antes de seguir. Cada fase: spec corto con `spec-primero`, test que falla primero, arreglo, puerta completa,
PR con la CI verde, capturas y visto bueno. Topes de uso: son **techos**, el consumo real se anota en `evidencia/uso.csv`.

| Fase | Objetivo | Criterio medible | Pruebas que fallan primero | Tope de uso | Qué ve el dueño / visto bueno |
|---|---|---|---|---|---|
| T | Torneo (C) | Tabla de medidas sin celdas vacías y ganador por la regla | Comparador sin núcleo → rojo | 3 sesiones; ≤ 25 % 5 h c/u; ≤ 15 % semanal total | La tabla y 2 capturas por candidato; aprueba el ganador |
| 0 | Esqueleto andante **en vivo**: la pantalla del prototipo ganador desplegada por la CI | **Todas** las puertas P01-P17 verdes + H1 | `version.py` (no hay deploy), `humo.py`, `sin_red.py`, `datos-reales` | 2 sesiones; ≤ 15 % semanal | La URL en su celular: una escapada, el total exacto, el mapa sin red, Reservar |
| 1 | Presupuesto completo (D10, D1): vehículo, personas, fechas, ARS/USD/CLP, IPC, rango | 3 cifras de control + 0 sin explicar + test de moneda desconocida | Propiedades y «moneda desconocida» en rojo | 2 sesiones; ≤ 12 % | Capturas del presupuesto en claro y oscuro |
| 2 | Mapa, estaciones y huecos sin red (D2, D7 ruta); extracto Patagonia completo | 0 mapas con 0 teselas (390 y 1366, claro y oscuro); km mostrados = km de la geometría | Conteo de teselas = 0 en rojo | 2 sesiones; ≤ 12 % | Ruta Mendoza-Villa Traful sin red, con huecos marcados |
| 3 | Lugares por niveles y Tips como filtro (D6, D4); importación de los datos de ruta-2027 | Migas en ≤ 3 toques; 79 lugares importados sin pérdida | Importador con 0 descartados en rojo | 2 sesiones; ≤ 12 % | Prototipo (capturas) **antes** de construir; después la pantalla real |
| 4 | Reservar y contactar (D7, D8, D9) | 100 % de botones al host esperado, con y sin SW, en vivo | `humo.py` con cada botón nuevo en rojo | 1 sesión; ≤ 8 % | Tocar cada botón en su celular |
| 5 | Favoritos y comparar (D5) | Reabrir un favorito recalcula con el núcleo y avisa si cambió | Test «favorito viejo con precio nuevo» en rojo | 1 sesión; ≤ 8 % | Prototipo y después la pantalla |
| 6 | Sincronización compu ↔ celular y retiro de ruta-2027 | Cambio en un dispositivo visible en el otro en ≤ 1 min con red; sin red no se pierde nada | Test de conflicto «gana el último» en rojo | 2 sesiones; ≤ 12 % | Una semana de uso real; decide F9 |

Total en techos: ≈ 15 sesiones y ≈ 95 % de **un** semanal, por eso se reparte en 3 semanas como mínimo. Si el semanal llega
a 60 %, el motor devuelve 5 y se pasa al modo mixto (LiteLLM) solo para lo mecánico.

## H. Definición de «lista para publicar»

**Lista = `python -X utf8 .claude/skills/bucle-hasta-publicar/scripts/puerta.py` devuelve 0.** Nada más. El modelo nunca la
declara por su cuenta. Puertas (la plantilla está en `.claude/skills/bucle-hasta-publicar/puerta.ejemplo.json`):

| ID | Puerta | Comando | Verde si |
|---|---|---|---|
| P00 | Motor probado | `python -X utf8 -m unittest discover -s .claude/skills/bucle-hasta-publicar/scripts -p "test_*.py"` | código 0 |
| P01 | Entorno Windows | `python tools/entorno.py && npm.cmd test` | toda la suite verde, 0 CRLF |
| P02 | Oráculo y cifras de control | `node tools/comparar.mjs privado/datos-reales` | 0 sin explicar; 3 cifras exactas |
| P03 | Datos reales | `node tools/datos-reales.mjs privado/datos-reales` | 0 descartados sin aviso |
| P04 | Datos malos visibles | `npm.cmd run test:malos && node tools/prohibidos.mjs src` | código 0 |
| P05 | Mutación | `node tools/sembrar.mjs --min 90 --n 30` | ≥ 90 % con ≥ 30 |
| P06 | Tipos y lint | `npx tsc --noEmit && node tools/lint-enlaces.mjs` | 0 errores; todo `href` pasa por `safeUrl` |
| P07 | Humo en vivo | `python tests/vivo/humo.py --sw con && python tests/vivo/humo.py --sw sin` | 100 % de hosts correctos |
| P08 | Versión en vivo | `python tests/vivo/version.py` | huella == HEAD |
| P09 | Celular | `python tests/e2e/celular.py` (Lighthouse + axe + táctil) | LCP ≤ 2500, CLS ≤ 0,1, axe 0 serias, 0 < 44 px |
| P10 | Sin red y sin IA | `python tests/vivo/sin_red.py` | total y mapa sin red; 0 llamadas a IA |
| P11 | Guardia de pruebas | `python tests/e2e/guardia.py` | 0 salidas reales |
| P12 | Módulos chicos y peso | `node tools/tamanos.mjs src --lineas 300 --kb 120` | código 0 |
| P13 | Tope de documentación | `python tools/tope_docs.py --kb 20 --pct 25` | código 0 |
| P14 | Un escritor, un pedidos | `python tools/escritor.py` | código 0 |
| P15 | Cierre con evidencia | `python tools/cierre.py` | 0 «sin verificar» evitables; huella de la puerta == HEAD |
| P16 | Fichas | `node tools/fichas.mjs` | toda dependencia con ficha |
| P17 | Delegado | `python tools/delegado.py` | commits delegados dentro de su lista |
| P18 | Seguridad | `semgrep --config .semgrep --error` | 0 hallazgos |
| P19 | Nada privado en el repo público | `python tools/nada_privado.py` | `privado/` ignorado y sin ningún archivo suyo en git ni en la historia; 0 secretos; 0 coincidencias con los datos reales del dueño (nombres de lugares, teléfonos, mails) en lo versionado |
| P20 | Carga manual de cada dato | `node tools/carga-manual.mjs` | cada tipo de dato (combustible, cotización, alojamiento, estación, lugar) tiene su ruta manual; mismo total con dato manual o importado |
| P21 | Las 3 opciones: deterministas y trazables | `python tests/opciones/exhaustivo.py` | 100 corridas iguales; coinciden con el optimizador exhaustivo; ninguna usa dato con confianza < 2 o vencido sin aviso; las 3 distintas o lo dice (sección K.5) |
| P22 | Verificación de datos | `node tools/verificar-datos.mjs` | 0 registros sin `fuente`, `fecha`, `nivel` y puntaje; contradicciones en `conflicto` y fuera de las opciones; validador de citas atrapa los casos sembrados (sección K.4) |
| H1 | Visto bueno del dueño | `evidencia/visto-bueno.json` | huella == HEAD y dice quién |

**Siempre a juicio del dueño (nunca automático):** cómo se ve y se lee cada pantalla en su celular y en la compu, qué
recorta del alcance, los textos, y si una cifra «le cierra» con su experiencia de viaje. Se aprueba con capturas
390×844 y 1366×768 y queda en `evidencia/visto-bueno.json` con la huella del commit que vio.

## J. Qué se reutiliza de ruta-2027 y qué se tira

| Se reutiliza (verificado que existe) | Cómo |
|---|---|
| `privado/datos-reales/*` (escapadas 3, lugares 79, estaciones 1646, rutas 4) | Copia en `RUTA/privado/` (fuera de git); el repo usa inventados con la misma forma |
| `tools/oraculo.py` (7.482 bytes) | Se adapta. **Ojo:** su `a_ars` devuelve el valor tal cual con una moneda desconocida (línea 11, verificado): repite la falla silenciosa de JS; en la app nueva tiene que dar error |
| `tools/comparar-nucleo.mjs`, `tools/mutar-nucleo.mjs` | Base del comparador (P02) y del sembrador (P05) |
| `rust/nucleo` | Candidato 3 del torneo y segundo oráculo local |
| `tests/e2e/acciones.py` (guardia que captura `mailto:`), `axe.py`, `lighthouserc.json` | Base de P07, P09, P11 |
| `.semgrep/reglas.yml` | Base de P18 |
| `fonts/atkinson-hyperlegible-*.woff2` | Tipografía |
| REA de `devolucion-5-12-plan.md` (parámetros de Booking y Airbnb, `wa.me/?text=`) | Spec de la fase 4 (verificar en vivo, no copiar a ciegas) |
| Las 3 cifras de control y el error PN-NOCHES | Tests de regresión desde el día 1 |

**Se tira:** `index.html` (297.799 bytes, monolito), `sw.js` actual, Worker de IA (`worker/ia.js`), login de GitHub,
`movil/` (envoltorio Expo con WebView), `vendor/leaflet`, el ciclo M0-M12 y los 166 KB de `continuidad.md` (la nueva empieza
vacía y con tope de 20 KB).

## K. Motor de datos: buscar, traer precios, verificar y armar las 3 opciones (pedido del dueño, 10/12)

*Fuentes revisadas el 10/12/2026 con búsqueda web; lo que no se pudo confirmar dice «no verificado».*

**Principios.** (1) Todo dato es un registro `{valor, fuente, fecha, nivel, evidencia}`; `nivel` = `confirmado` (lo dijo el
lugar o una fuente oficial, con fecha) / `publicado` (visto en un aviso, con fecha) / `estimado` (calculado de otros) /
`manual` (lo cargó el dueño) / `sin dato`. (2) Los **recolectores** corren **fuera** de la app (GitHub Actions programadas
sobre datos abiertos, o en la PC del dueño); la app solo lee archivos estáticos y su base local. (3) La app **nunca inventa**:
sin dato dice «sin precio cargado». (4) La IA, si existe, es **extractor con evidencia** (copia texto de una fuente, no
genera hechos) y su salida es siempre «a verificar».

### K.1 Qué se puede traer de forma automática y legal (y qué no)

> **REEMPLAZADA el 10/12 por `docs/02-fuentes-verificadas.md`.** El dueño pidió verificar antes de mencionar; al hacerlo,
> cambiaron filas: el BCRA anda sin token (probado), Bluelytics se descarta, el dataset de combustible da 404 hoy, Google
> Places no se puede guardar, y el extracto de OpenStreetMap se baja de Geofabrik (sin Overpass). Lo que sigue en esta tabla
> es la versión **anterior, de búsqueda**, y no vale donde contradiga a `02`.

| Dato | Fuente | Qué se verificó | Decisión |
|---|---|---|---|
| Combustible por estación | [datos.gob.ar, «Precios en surtidor, Res. 314/2016»](https://datos.gob.ar/ar/dataset/energia-precios-surtidor---resolucion-3142016) (CSV, «cada hora» según la ficha) | La página **no especifica licencia** y sus fechas son inconsistentes | Recolector diario **solo si** se confirma que se puede republicar; si no, la app lo pide directo al portal o el dueño lo carga (manual). No verificado: acceso desde el navegador |
| Cotizaciones | [API de Estadísticas Cambiarias del BCRA v1](https://www.bcra.gob.ar/noticias/nuevo-impulso-a-la-transparencia-financiera-el-bcra-lanza-la-api-de-estadisticas-cambiarias/) | Existe y un paquete de terceros dice que no pide token; **no verificado** en fuente oficial que sea gratis ni sus límites | Recolector diario; plan B manual. Se confirma en la fase 1 |
| Restaurantes, alojamientos, camping, estaciones, atractivos (lugares nuevos) | OpenStreetMap (ODbL, con atribución) por [Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API) | El servidor público tiene cuotas (HTTP 429) y banea apps que abusan; OSM trae nombre, ubicación y a veces teléfono o web, **no precios ni calificaciones** | Un recolector hace pocas consultas por región y publica un extracto fechado; **la app nunca consulta Overpass** |
| Precio de alojamiento | [Booking Demand API](https://developers.booking.com/demand/docs/getting-started/prerequisites) | Solo para **socios afiliados** con contrato y contacto comercial; no está al alcance de una persona. Airbnb: no encontré API pública (no verificado) | **No hay precio automático legal de Booking ni de Airbnb.** Se usa el camino K.2 |
| Calificaciones, horarios, fotos | Google Places | Los [términos](https://cloud.google.com/maps-platform/terms/maps-service-terms) limitan guardar datos (coordenadas hasta 30 días en algunos servicios; `place_id` sí). Costo y clave: no verificado | No se guarda. Solo enlace «Ver en Google Maps» |
| Reels y recomendaciones de Instagram | [Instagram Graph API, búsqueda por hashtag](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-facebook-login/hashtag-search) | Pide cuenta business o creator, revisión de la app (App Review) y tiene tope de 30 hashtags por 7 días; no sirve para descubrir reels solo | **No hay descubrimiento automático de reels.** Camino K.3 |
| Scraping de Booking, Airbnb o Instagram | — | Suele ir contra sus términos y se rompe (en ruta-2027 el scraping con Firecrawl fue una de las dependencias frágiles). No revisé sus términos hoy | **Prohibido en el plan** |

### K.2 Precio de alojamiento sin inventar (cuatro caminos, de más a menos confiable)

1. **Consulta directa:** la app arma el mensaje de WhatsApp o mail con fechas y personas (ya existía «Copiar mensaje»); el
   dueño anota la respuesta con un toque → `confirmado`, con fecha.
2. **Aviso visto:** botón «Abrir publicación con mis fechas» (Booking y Airbnb aceptan fechas en la URL, a verificar en vivo
   en la fase 4); el dueño ve el precio y lo carga → `publicado`, con fecha.
3. **Estimado:** rango por tipo y zona calculado con **precios que el propio dueño cargó** (mínimo, mediana, máximo); nunca un
   número suelto. → `estimado`, con cuántos datos lo respaldan.
4. **Sin dato:** se dice y se pide.

Cada precio tiene vencimiento (propuesta a confirmar con datos reales: alojamiento 30 días, combustible 7, cotización 1).
Vencido = aviso en pantalla, no se oculta.

### K.3 Recomendaciones nuevas y reels

- **Entrada de reels:** el dueño comparte el reel a la app (la PWA instalada puede recibir enlaces compartidos; **no
  verificado** en su celular) o pega enlace y texto. La app guarda enlace, texto y fecha; busca el nombre en el extracto de
  OSM para ubicarlo; queda como `recomendación a verificar`. Con IA opcional, un extractor lee del texto nombre, lugar y
  precio mencionado **citando la frase exacta**; un validador sin IA comprueba que la frase está en el texto y que el número
  coincide (ataja el error de ruta-2027 de datos inventados por un modelo).
- **Nuevas recomendaciones sin Instagram:** OSM (lugares que todavía no guardaste cerca de tu ruta, por tipo) y, si se
  confirma su licencia, Wikivoyage/Wikidata (no verificado hoy). Todas entran como `a verificar`.

### K.4 Cómo se chequea la veracidad (reglas escritas, sin IA, con puntaje de confianza 0 a 4)

Un punto por cada cosa que se cumple: (1) **existe**: aparece en ≥ 2 fuentes independientes (por ejemplo OSM + el reel + su web);
(2) **está donde dice**: las coordenadas caen cerca de la localidad nombrada; (3) **está vivo**: su enlace oficial responde y
se verificó hace menos de N meses (lo corre el recolector semanal, solo sobre lugares públicos); (4) **precio vigente**: nivel
`confirmado` o `publicado` y no vencido. **Contradicción** (dos fuentes difieren más de X %): queda `en conflicto` y **no entra a
las opciones** hasta que el dueño resuelva. Umbrales N y X: se fijan midiendo con los datos reales en la fase D, antes de
construir las opciones. **Regla de entrada a las 3 opciones: confianza ≥ 2.** Lo demás se muestra aparte como sugerencia.

### K.5 Las 3 opciones por tipo de presupuesto, sin azar

- **Determinista y exacto, sin IA:** para cada noche o tramo, se filtran candidatos (cerca de la ruta, capacidad, confianza
  ≥ 2, precio no vencido) y se elige por **programación dinámica** (el espacio es chico, así que no hace falta heurística): *Económico* =
  menor costo total; *Equilibrado* = mayor puntaje de calidad con costo ≤ tope; *Confort* = mayor calidad. Desempate fijo por
  identificador: **mismo viaje y mismos datos, mismo resultado**. Cada elección trae su porqué («más barato a 12 km de la ruta,
  confianza 3/4, precio visto hace 5 días»).
- **Qué se garantiza (puerta P21):** determinismo (100 corridas iguales); total = suma de filas contra el oráculo Python;
  cada opción cumple su regla y su tope contra un optimizador exhaustivo en Python; ninguna usa un dato con confianza < 2 ni
  vencido sin aviso; las tres son distintas (si no, lo dice); cada fila muestra fuente y fecha.
- **Qué NO se puede garantizar, y la app lo dice:** que el precio siga igual al reservar, que haya disponibilidad, que el lugar
  esté abierto hoy. Por eso cada opción trae «Confirmar con el alojamiento».

### K.6 Fases nuevas (techos, no consumos medidos) y puertas

| Fase | Objetivo | Criterio medible | Tope de uso |
|---|---|---|---|
| D | Recolectores de datos abiertos (cotización, combustible si se puede, extracto OSM) + registro con nivel y fecha + carga manual | Archivos con fecha < 48 h en lo vivo; 0 datos sin fuente; fallo de un recolector = aviso, no silencio | 2 sesiones; ≤ 12 % semanal |
| R | Reels y recomendaciones a verificar + reglas de confianza (K.4) | 100 % de los registros con puntaje; contradicciones en conflicto; validador de citas con 0 falsos aceptados en casos sembrados | 2 sesiones; ≤ 12 % |
| O | Las 3 opciones (K.5) | Puerta P21 en verde con los 3 viajes reales | 2 sesiones; ≤ 12 % |

Con esto el plan pasa de ≈ 95 % a ≈ 130 % de **un** semanal en techos: se reparte en 4 semanas o más. El motor corta solo
(código 5) si el uso llega a los topes. **Sin verificar en K:** licencia de republicación de precios de combustible y de
Wikivoyage; límites del BCRA; recepción de enlaces compartidos en el celular del dueño; términos de scraping de Booking,
Airbnb e Instagram (no se leyeron; el plan simplemente no scrapea).

### K.7 Agente de datos con herramientas (pedido del dueño: «la IA debe poder hacer más», con estructura, autofix y problemas en tiempo real)

Reemplaza lo de «la IA solo copia texto». La IA **puede más**, pero siempre **entre un validador determinista y una lista
cerrada de herramientas**; así no inventa datos y todo queda registrado.

| Capa | Qué hace | Regla |
|---|---|---|
| Herramientas de **lectura** | leer una página pública (respeta `robots.txt`, ritmo limitado, se identifica con un contacto), leer el extracto de OSM, leer cotizaciones, leer la base local | sin permiso especial; tope de llamadas por corrida |
| Herramientas de **cálculo** | llamar al núcleo y al optimizador de las 3 opciones | la IA **no calcula plata por su cuenta**: pide la cuenta al núcleo |
| Herramientas de **escritura local** | guardar un registro `{valor, fuente, fecha, nivel, cita}` | entra solo si el validador comprueba que la cita está en la fuente y que el número coincide |
| Herramientas de **salida** (escribir a un negocio) | dejar un borrador en cola, o enviarlo | ver K.8: aprobación y topes |
| **Registro** | cada llamada va a `evidencia/agente.jsonl` | sin registro, la puerta P22 falla |

**Autofix y problemas en tiempo real, en dos niveles:**
1. *En la app, sin IA:* reintentos con espera creciente; una fuente que falla 3 veces pasa a «caída» y se usa el último dato **con su fecha**;
   cambia a la fuente de respaldo; siempre queda la carga manual; la pantalla avisa qué pasó.
2. *En los recolectores, con IA:* si uno falla o cambia el formato de su fuente, el agente lee el registro del fallo, escribe
   **primero el test que falla** y propone el arreglo en un PR. **Entra solo si la puerta completa da 0**, y los cambios de
   código los aprueba el dueño; nunca despliega solo. Tope: 3 intentos por semana y por recolector.

**Navegación automática:** solo páginas públicas **del propio alojamiento o negocio**, con ritmo limitado. **Booking, Airbnb e
Instagram: no** (sin acuerdo no hay acceso legal, ver `02`). No se evaden bloqueos ni CAPTCHAs: si una página los pone, se marca
«requiere contacto humano».

### K.8 Contacto para confirmar precios (automatizado dentro de topes)

- **Mail:** sale de un subdominio propio (por ejemplo `consultas.<tu dominio>`, **a confirmar que `condorlabs.com.ar` es tuyo:
  hoy no respondió**), con SPF, DKIM y DMARC. Texto que se identifica: «Somos una app en desarrollo que ayuda a planificar
  vacaciones; consulta puntual por precio y disponibilidad para estas fechas; si no querés recibir más, respondé NO».
- **Topes:** 1 consulta por negocio cada 30 días, máximo 10 por día, lista de bajas obligatoria, y las respuestas vuelven a un
  buzón que la app lee y anota (`confirmado`, con fecha). **La primera tanda la aprobás vos** (plantilla y lista); después
  corre sola dentro de esos topes.
- **WhatsApp:** solo enlace `wa.me` con el texto armado; lo manda el dueño con un toque. La API oficial exige opt-in y plantillas
  aprobadas para escribirle primero a un negocio (BÚSQUEDA, ver `02`).
- **Pendiente:** el marco legal argentino para mensajes comerciales y datos de contactos (no verificado).

### K.9 Escenarios y cálculo avanzado

- **Oráculo exhaustivo (solo desarrollo):** enumera **todos** los escenarios de una grilla (noches × tipo de alojamiento ×
  vehículo × personas × moneda × antigüedad del precio) con DuckDB o Polars y los compara con el resultado del cliente. Optimizador
  de referencia con programación entera (HiGHS u OR-Tools). **Licencias: de memoria, sin verificar hoy**; se piden en la
  ficha F11 con la prueba de 1 día de siempre.
- **«Sin errores salvo el valor y su fuente»** se prueba con una propiedad: cambiar un solo valor de entrada cambia el total
  **exactamente** en esa cantidad (prueba metamórfica), más el redondeo hecho una sola vez al final.
- Esto **reemplaza** el «DuckDB / Polars: No» de la sección E.

### K.10 Tu colección (hallazgo)

Las colecciones guardadas no alcanzan: `d1-lugares.json` y `precios-ig.json` traen solo tipo, región y precio en texto (y el
código del post), **sin nombre ni contacto**. Antes de filtrar «lo mejor al menor costo» hace falta leer la base D1 (solo
lectura) o que exportes la colección. Detalle en `02-fuentes-verificadas.md`.

## Sin verificar en este documento

Pesos reales de Preact, MapLibre, Flutter web y Compose web; tamaño del recorte PMTiles; límites del plan gratis de
Cloudflare y de los minutos de CI; texto actual de la política de teselas de OSM; licencia y formato de los precios en
surtidor; licencia de Atkinson Hyperlegible en el archivo. Cada uno se mide en la fase indicada, no se supone.

## L. Decisiones del dueño (10/12, noche), ejecución y factibilidad

**Interpretaciones que hay que confirmar** (el dueño dijo «ajustá el plan y ejecutá», sin responder A, B o C ni las fichas una por una):

1. **Alcance = opción B:** sin login con GitHub ni Play Store; IA con herramientas (K.7); APK opcional al final, empaquetando la misma PWA.
2. **Fichas F1 a F4 y F6 aprobadas por la orden «ejecutá»:** paquetes npm del torneo, MapLibre y PMTiles, target `wasm32`, binario `pmtiles`, repo **público** `luismarceloescudero-debug/ruta` con licencia MIT. **F5 (token de Cloudflare) y F12 (dominio) las hace el dueño** con una guía paso a paso. F7 (Flutter, Kotlin) y F10 (Play Store): no. F11 (DuckDB, HiGHS u OR-Tools): ficha dentro de la sesión, licencias a verificar.
3. **Repo público:** la primera subida solo después de que la puerta P19 dé verde y de sacar de los documentos las rutas locales y las citas con datos personales.
4. **Dominio `condorlabs.com.ar` (del dueño, comprado en NIC.ar):** la Fase 0 se publica primero en `*.workers.dev`, así que el dominio **no bloquea nada**. Después: DNS en Cloudflare (plan gratis) y delegación desde NIC.ar → `ruta.condorlabs.com.ar` (la app) y `consultas.condorlabs.com.ar` (mail con SPF, DKIM y DMARC). La sesión escribe la guía paso a paso (qué botón, qué ves, qué copiar) **después de leer la ayuda oficial de NIC.ar**.
5. **Combustible:** referencia nacional de Vialidad (ver `02`), más carga manual por estación.
6. **«Indexar la búsqueda a través de ellos» (Booking, Airbnb, Google):** tres vías posibles, **a verificar en la sesión**: (a) enlaces de búsqueda con fechas puestas (abre su sitio; no trae el precio a la base); (b) herramientas del programa de afiliados de Booking por CJ una vez registrado (buscador embebible, enlaces con tu identificador): **no verificado qué incluye**; (c) buscar dentro de la web de cada alojamiento con un buscador oficial: **no verificado** vigencia ni cupos. Ninguna trae precios a la base sin un acuerdo.

**Qué se ejecuta ahora (sesión nueva):** Fase **T** (torneo de arquitecturas, sección C) y Fase **0** (esqueleto andante en vivo, sección G), con el bucle `bucle-hasta-publicar` y sus topes (5 h ≥ 70 %, semanal ≥ 60 %, 12 iteraciones). Después, si queda uso, las verificaciones pendientes de `02` y el análisis de la colección (K.10).

**Veredicto de factibilidad (honesto):**

| Parte | ¿Se puede? | Sobre qué base |
|---|---|---|
| Cuentas exactas del presupuesto | **Sí** | Ya hecho en ruta-2027: 0 diferencias sin explicar en 10.640 casos |
| App que anda con y sin red | **Sí** | Técnica estándar; se mide en el torneo (la regla «sin red» es eliminatoria) |
| Cotizaciones al día | **Sí** | API del BCRA probada en vivo sin token (límites sin verificar) |
| Lugares nuevos cerca de la ruta | **Sí** | Extractos de Geofabrik leídos (ODbL); flujo completo sin probar |
| Carga manual de todo dato | **Sí** | Diseño propio, sin dependencias externas |
| 3 opciones por presupuesto, deterministas | **Sí** | Matemática exacta; es lo que se construye en la fase O |
| Confirmar precios de alojamiento | **Sí, con contacto** | Mail con topes y WhatsApp con un toque; depende de que el negocio responda |
| Reels como punto de partida | **Parcial** | Los compartís vos; no hay descubrimiento automático |
| **Precio de alojamiento automático desde Booking o Airbnb** | **No** (sin contrato) | API solo para socios; sin vía abierta |
| **Guardar calificaciones y precios de Google** | **No** | Los términos no lo permiten |
| Precio de combustible por estación | **Sin resolver** | Sin fuente verificada |

**Conclusión:** una app **útil, exacta y honesta** es posible. La versión «todo automático y todo verificado» no lo es para los precios de alojamiento: ahí la app pide, muestra de dónde viene cada dato y cuándo se vio. Costo: ≈ 130 % de un semanal del plan en los topes, o sea 4 semanas o más; las dos fases de hoy **no** entran en un solo bloque de 5 horas, y el bucle frena y deja todo escrito.
