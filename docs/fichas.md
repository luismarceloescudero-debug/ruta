# Fichas de dependencias de terceros (puerta P16)

Cada dependencia de `package.json` y de cada `Cargo.toml` tiene una fila acá, con fuente, licencia y versión **instalada**
(leída del `package.json` de cada paquete el 10/12/2026). Todas son de código abierto y se instalaron con
`npm install --ignore-scripts` (sin scripts de instalación). Aprobación: el dueño autorizó F1 a F4 el 10/12/2026 al ordenar
ejecutar el plan (ver `01-plan-maestro.md`, sección L). Cómo deshacer cualquiera: borrar `node_modules`, revertir el commit
del `package.json` y del `package-lock.json`.

| Paquete | Versión | Licencia | Fuente | Para qué | Ficha del plan |
|---|---|---|---|---|---|
| typescript | 7.0.2 | Apache-2.0 | https://www.npmjs.com/package/typescript | Tipos estrictos y `switch` exhaustivo por moneda (`tsc --noEmit`) | F1 |
| vite | 8.4.2 | MIT | https://www.npmjs.com/package/vite | Empaquetar la app (build) y servir en desarrollo | F1 |
| preact | 11.3.0 | MIT | https://www.npmjs.com/package/preact | Interfaz (runtime de pocos KB) | F1 |
| @preact/signals | 2.12.0 | MIT | https://www.npmjs.com/package/@preact/signals | Estado reactivo (escapada y moneda elegidas) | F1 |
| fast-check | 4.11.0 | MIT | https://www.npmjs.com/package/fast-check | Pruebas de propiedades del núcleo (ya usado en ruta-2027) | F1 |
| maplibre-gl | 6.22.0 | BSD-3-Clause | https://www.npmjs.com/package/maplibre-gl | Mapa de la ruta, cargado en diferido | F2 |
| pmtiles | 4.5.0 | BSD-3-Clause | https://www.npmjs.com/package/pmtiles | Leer el mapa base recortado (fase 2) | F2 |

## Herramientas fuera de npm

| Herramienta | Versión | Licencia | Fuente | Estado |
|---|---|---|---|---|
| Rust, target `wasm32-unknown-unknown` | rustc 1.100.1 | MIT o Apache-2.0 | https://www.rust-lang.org (por `rustup target add`) | Instalado (F3), solo para medir el candidato 3 en el torneo |
| wasm-bindgen-cli | — | MIT o Apache-2.0 | https://github.com/rustwasm/wasm-bindgen | **No se instaló**: el candidato 3 usa exportaciones WASM crudas |
| pmtiles (go-pmtiles, binario) | — | BSD-3-Clause | https://github.com/protomaps/go-pmtiles | Pendiente (F4), fase 2 |
| wrangler (Cloudflare) | última, vía `npx` | MIT o Apache-2.0 | https://github.com/cloudflare/workers-sdk | **Solo en la CI de GitHub, no se instala en la PC.** Publica el Worker con `wrangler deploy`. Ficha para que el dueño la confirme: sin su OK no se activa el despliegue (faltan además el token y el dominio). |

## Datos de lugares y pistas (fase 3)

| Dato | Origen | Nivel de certeza | Dónde vive | Costo / salida |
|---|---|---|---|---|
| 28 lugares y pistas de **demostración** | Inventados por `tools/datos_catalogo_demo.py` (enlaces a `example.com` y videos de ejemplo) | `supuesto` | `public/datos/catalogo.json` (repo público) | 0. Se borra el archivo |
| 79 pistas de **ruta-2027** (guardadas desde reels) | `privado/datos-reales/d1-lugares.json`, que el dueño trajo de ruta-2027. Solo `tipo`, `region` y `precio` en texto; **sin nombre ni enlace** | `reel` (lo dijo el reel, sin segunda fuente) | `privado/` (ignorado por git) o el equipo del dueño (`localStorage`, claves `ruta.catalogo.v1`, `ruta.pistas.v1`, `ruta.promovidos.v1`) | 0. Borrar `privado/catalogo-real.json` y las claves |
| Pistas y lugares cargados a mano | El dueño, en la pantalla Lugares | `manual` | `localStorage` del equipo | 0 |

| 449 pistas de la **colección de Instagram del dueño** | Exportación oficial que el dueño pidió a Instagram (`saved_collections.json`, colecciones Escapadas, Para viajar, Excursiones y Restobar; 452 reels, 3 repetidos). Trae enlace, descripción, cuenta dueña y colección. Tipo y región se **deducen por reglas escritas** (`src/instagram.js`), no por IA | `reel` (sin verificar; los datos de contacto de terceros que aparezcan en una descripción quedan solo en el equipo del dueño) | `privado/instagram-export/` (solo los dos archivos de «guardados»; lo demás del export, como mensajes y seguridad, se mandó a la Papelera) y `privado/catalogo-instagram.json` | 0. Salida: borrar esas dos rutas y la clave `ruta.catalogo.v1` del navegador |

Sin dependencias nuevas. Los enlaces de pistas aceptan **cualquier host `https`** (sin usuario ni clave) mediante `safeUrl(url, null)`: lo carga el
dueño, se abre con `rel="noopener noreferrer"` y nunca se usa para Reservar (que sigue con lista blanca). **No** se hace scraping de
Instagram, YouTube ni ningún sitio. Lugares reales con nombre: fase aparte, desde OpenStreetMap (ODbL), con su propia ficha.

## Código propio con dependencias

`torneo/c3-wasm/rust` (`ruta_nucleo`) no tiene dependencias de crates.

## Datos de la fase 1 (10/12/2026)

| Dato | Fuente | Licencia y límites | Nivel | Cómo se actualiza / deshace |
|---|---|---|---|---|
| Cotizaciones USD y CLP (`public/datos/cotizaciones.json`) | BCRA, Estadísticas Cambiarias v1.0 (`api.bcra.gob.ar/estadisticascambiarias/v1.0/Cotizaciones`), probada en vivo el 10/12/2026 | Sin token. Aviso legal del BCRA: uso informativo, citar fuente, **no comercial**; límites de uso sin verificar (ver `02-fuentes-verificadas.md`) | `publicado` | `python -X utf8 tools/traer_datos.py`; si el BCRA falla no pisa nada. Vence a los 3 días (aviso en pantalla) |
| IPC mensual (`public/datos/ipc.json`) | BCRA, serie «Inflación mensual» (id 27, dato del INDEC), `api.bcra.gob.ar/estadisticas/v4.0/monetarias`, probada en vivo | Igual que arriba | `publicado` (2,2 % al 31/10/2026); la proyección hacia adelante es `supuesto` | Mismo script. Deshacer: volver el archivo del commit anterior |
| Consumo por vehículo (`src/tarifas.js`) | Valores típicos redondeados, **sin fuente verificada** | Propio | `supuesto` | Cambiar `dl100` |
| Temporadas y factores 1,30 / 1,00 / 0,85 | Criterio propio, **sin fuente verificada**; no incluye feriados ni Semana Santa | Propio | `supuesto` | Cambiar `temporadaDe` y `PERMIL` |
| Precio del gasoil (145.000 / 175.000 centavos el litro) | Inventado para la demostración | Propio | `supuesto` | Cambiar `NIVELES` |

| Feriados nacionales de Argentina (`public/datos/feriados.json`) | ArgentinaDatos, `api.argentinadatos.com/v1/feriados/AAAA` (código MIT, repo `enzonotario/argentinadatos.com`, 255 estrellas, activo el 10/12/2026), probada en vivo: 2026 y 2027 sí, 2028 da 404. Sirve JSON estático | Licencia MIT del código; de las series, sin cláusula leída | `publicado`. Fechas «trasladables» de años futuros = las de calendario, pueden moverse | `python -X utf8 tools/traer_feriados.py` (no pisa nada si falla; omite años sin lista). Deshacer: volver el archivo del commit anterior |
| Semana Santa | Algoritmo de Pascua (Meeus/Jones/Butcher), `src/feriados.js` | Cálculo propio | `estimado` (exacto, no cargado) | Sin dato que actualizar |
