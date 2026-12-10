# Resultado del torneo de arquitecturas (fase T, sección C del plan)

*10/12/2026. Todo se midió en esta PC (Windows 11, Node 24, Python 3.12, Chromium de Playwright, Rust 1.100.1). Las reglas y los
pesos son los de `01-plan-maestro.md` C.4, escritas antes de medir. Cada número sale de un comando de `tools/` o de `tests/`.*

> **EMPATE TÉCNICO entre c1 y c2, sobre UNA sola muestra.** El 29 % de ventaja de c1 viene de las columnas de herramientas
> (peso 10) y del encargo «agregar BRL» (peso 30), que es una sola corrida de un agente barato por candidato. Sacando esas dos
> columnas, c2 queda 3 % arriba (9,1 contra 8,8). Si el dueño prefiere c2, se cambia: los prototipos perdedores siguen en `torneo/`.

## Ganador por la regla escrita: candidato 1 (JavaScript con módulos ES + PWA, sin build)

Puntaje 9,33 contra 7,22 (candidato 3) y 6,83 (candidato 2). La regla pedía ganar por ≥ 10 %: gana por 29 %.
**Pero léase el recuadro de límites antes de dar el torneo por cerrado.**

## Descarte en papel (sin instalar)

| Candidato | Regla | Resultado |
|---|---|---|
| (6) Servidor + cliente fino | Las cuentas deben salir sin red | **Eliminado por definición.** Sobrevive solo como sincronización (fase 6) |
| (4) Flutter | Peso inicial web > 3 × 120 KB gzip | **Descartado sin medir**: por lo que se sabe de memoria, el motor web de Flutter trae un binario de varios cientos de KB comprimidos antes de dibujar nada. `[imposible: no se instaló ni se midió; F7 no está autorizada]`. Se reabre si el dueño aprueba F7 |
| (5) Kotlin Multiplatform (Compose) | Destino web estable y peso > 3 × 120 KB | **Descartado sin medir**, mismo motivo. `[imposible: no se instaló ni se midió; F7 no está autorizada]` |

## Prototipos construidos (misma pantalla, mismos datos inventados)

1. `torneo/c1-js`: JS con módulos, sin build (un script de copia arma la carpeta de despliegue). Núcleo con `bigint`.
2. `torneo/c2-ts`: TypeScript estricto + Preact + Signals + Vite. Núcleo con `bigint` y `switch` exhaustivo por moneda.
3. `torneo/c3-wasm`: núcleo Rust (i128, sin crates, exportaciones WASM crudas, sin `wasm-bindgen`) + la interfaz del 2.

## Medidas

| Medida | Cómo | c1 JS | c2 TS+Preact | c3 Rust/WASM |
|---|---|---|---|---|
| Exactitud (eliminatoria) | `tools/comparar.mjs`: 10.012 casos con 645 datos malos, contra `oraculo.py` | **0 dif.** | **0 dif.** | **0 dif.** |
| Cifras de control | 2.510.646 / 3.038.391 / 2.045.832 | exactas | exactas | exactas |
| Sin red (eliminatoria) | `tests/vivo/sin_red.py`: total, mapa, USD/CLP, otra escapada, enlace, 0 llamadas a IA | pasa | pasa | pasa |
| LCP móvil simulado (mediana de 5) | `tools/medir_carga.py`: 390 px, CPU 4× más lenta, 4G lenta | 1464 ms | **1268 ms** | 1312 ms |
| Ms hasta ver el total (mediana) | ídem | 1109 | **955** | 981 |
| CLS | ídem | 0 | 0 | 0 |
| Peso inicial gzip (sin mapa) | ídem | 16,9 KB | **14,5 KB** | 26,4 KB |
| Peso total gzip (con mapa) | ídem | 461,6 KB | **321,6 KB** | 333,6 KB |
| Encargo «agregar BRL» (agente barato, modelo Haiku) | prueba roja primero; intentos hasta verde | 1 intento | 2 intentos | 1 intento |
| …archivos y líneas de código tocadas | `git diff` sin datos ni binario | 2 archivos, 7 líneas | 3 archivos, 10 líneas | 5 archivos, 27 líneas |
| …regresiones después del encargo | corrida completa de pruebas | 0 | 0 | 0 |
| …señal del compilador | se agregó BRL solo a `MONEDAS` | ninguna | 2 de 3 sitios señalados | 2 de 3 de TypeScript; el `match` de Rust tiene comodín y no avisa |
| Herramientas (sin MapLibre ni PMTiles) | fichas nuevas / MB de toolchain / s de build | 0 / 0 / ~0 | 4 / ~32 MB / ~12 s | 5 / ~131 MB / ~18 s |

Puntajes (0 a 10, contra el mejor de cada fila; pesos del plan renormalizados a las 5 columnas medidas = 90 puntos):

| Columna (peso) | c1 | c2 | c3 |
|---|---|---|---|
| Riesgo de que el modelo rompa algo (30), solo el encargo BRL | 10 | 5 | 10 |
| Tiempo hasta primer uso (20), por LCP | 8,66 | 10 | 9,66 |
| Esfuerzo de agregar una moneda (15), por líneas | 10 | 7,0 | 2,6 |
| Peso gzip (15), promedio inicial y total | 7,75 | 10 | 7,56 |
| Costo de herramientas (10) | 10 | 0,94 | 0,44 |
| **Total sobre 10** | **9,33** | **6,83** | **7,22** |

## Límites de esta medición (importante)

- **No se midió** «el enlace de Booking pierde las fechas» (peso 10) ni el cronómetro en el celular del dueño (F8, no dio el modelo),
  ni Lighthouse real (no está autorizado instalarlo; se usó una medición equivalente con el navegador). Esas columnas quedan sin
  medir para los tres: la regla del plan dice que no se extiende el tope.
- El encargo a un agente barato es **una sola muestra** por candidato: el 2 falló el primer intento por el formato del símbolo
  R$ (la prueba lo atajó) y los otros no. Es ruido plausible. Con otra muestra podrían invertirse 1 y 2.
- Sensibilidad: sacando las columnas de riesgo y de herramientas, c2 saca 9,1 contra 8,8 de c1 (3 % de diferencia): **empate técnico**,
  que por la regla desempata el que pide menos fichas y menos toolchain, o sea c1.
- El candidato 3 nunca gana: pesa +12 KB sobre el 2 (cumple el tope de 60 KB y su LCP empeora 3 %) pero no mejora la exactitud
  y es el más caro de cambiar.
- **Lo que c1 no tiene y c2 sí:** `switch` exhaustivo comprobado por el compilador. Mitigación para la fase 0: `// @ts-check` y
  JSDoc en los módulos del núcleo, comprobados con `tsc --noEmit --checkJs` (typescript ya está aprobado en la ficha F1, solo como
  comprobador, sin build) y las pruebas de moneda desconocida de P04.
- Prior del plan: «gana el 2». La medición **no lo confirmó**: el 2 es el mejor en peso y velocidad, pero cuesta ~32 MB de
  herramientas y 4 fichas por una diferencia de ~200 ms de LCP en un celular simulado.

## Decide el dueño

Aprobar c1 como base de la fase 0 (recomendado por la regla) o pedir el 2. El código de los tres queda en `torneo/` hasta decidir;
los perdedores se borran después.

Evidencia cruda: `evidencia/torneo/` (local, no se sube). Uso del plan durante la fase T: 5 h de 28 % a ~45 %, semanal de 35 % a 36 %.
