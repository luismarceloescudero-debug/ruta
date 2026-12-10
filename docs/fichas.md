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

## Código propio con dependencias

`torneo/c3-wasm/rust` (`ruta_nucleo`) no tiene dependencias de crates.
