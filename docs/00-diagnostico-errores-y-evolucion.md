# Diagnóstico de ruta-2027: errores al entregar y evolución / involución

*Escrito el 10/12/2026. Es la base del plan de la app nueva. Fuentes: 302 commits de `ruta-2027` (14/11 a 9/12), 36 chats
(`.jsonl`) de ruta-2027 y sus worktrees, `docs/continuidad.md` (166 KB), `docs/specs/*`, y `~/.claude/errores-y-lecciones.md`
(lecciones de FlotaControl y otros proyectos). Cómo se contó: búsqueda por palabras en los chats (quejas del dueño, y frases
del modelo como «no verifiqué», «tenés razón», «error mío»). **Son conteos de coincidencias, no exactos, y no se leyeron los
chats de los otros proyectos (solo sus lecciones ya escritas).** Los hechos con fecha salen de commits o de frases literales.*

## 1. Lo esencial en tres frases

1. La app creció mucho (140 KB → 298 KB en 26 días) y se llenó de pruebas, pero **el dueño preguntó tres veces «¿ya funciona?»
   y las tres veces la respuesta fue no** (27/11, 3/12, 5/12), siempre por la **misma clase de falla**: enlaces, mapa, topes, flujo.
2. Esas fallas **no las atrapó ninguna prueba** porque las pruebas miraban el código y datos inventados, no la app viva con
   datos reales ni el celular del dueño.
3. El experimento de Rust (9/12) dio un resultado honesto: **el lenguaje de las cuentas no era el problema** (Rust y JS dan lo
   mismo en 10.640 casos). El problema es **integración, lo vivo, los datos reales y la interfaz**.

## 2. Catálogo de errores del modelo al entregar (E01 a E20)

Cada uno se vuelve una **puerta** medible en el plan (columna «Puerta que lo ataja»).

| # | Error | Evidencia | Puerta que lo ataja |
|---|---|---|---|
| E01 | Dio «hecho» con CI en verde mientras los enlaces de Booking, Airbnb y «Entrar con GitHub» estaban rotos | `sw.js:45-53` interceptaba rutas del Worker; dueño 3/12: «NO funcionan los enlaces, se abre otra pestaña de ruta 2027» | Humo con clics reales sobre el sitio **en vivo**, con y sin service worker |
| E02 | Lo vivo no era lo del repo | Fase 4 mergeada con el Worker viejo; CSP y caché sin deploy (20/11) | `/version` con huella del código + chequeo en vivo en la CI |
| E03 | Probó con datos inventados | «No hay datos reales en el repo… probé con lugares inventados» (3/12); «nunca probé con tus datos reales» (27/11) | Puerta de datos reales: corre contra una copia de los datos del dueño |
| E04 | La app comparaba pesos con dólares y casi nada «entraba» en el presupuesto | informe de auditoría 27/11 | Oráculo exacto + cifras de control |
| E05 | Fallas en silencio: un dato malo se vuelve 0 o pesos | `aARS` y `aMoneda` (`+v||0`); contacto descartado sin aviso; JSON roto pisado | Regla: dato malo = error visible; test «moneda desconocida falla» |
| E06 | El tope de consultas de IA se gastaba solo | «Llegaste al tope de consultas de hoy» (24/11, 3/12, 5/12); «la app sigue sin funcionar» (24/11) | Presupuesto de llamadas medido en la prueba; la app sirve sin IA |
| E07 | Interfaz rota que solo se ve en el celular | mapa en blanco; «10» partido (1 sobre 0); opción Confort vacía; armar tardaba | Capturas en celular y compu **vistas por una persona** antes de «listo» |
| E08 | Casi cada entrega termina con «lo que no verifiqué» | 13 «no verifiqué», 11 «sin verificar», 5 «no pude verificar» en los chats | «Listo» imposible si queda algo sin verificar que se podía verificar |
| E09 | Entorno Windows sin normalizar | cp1252 (me pasó hoy otra vez), CRLF, `sha256sum`; 5 tests «ya fallaban en Windows» y se aceptaron | Primer paso de cualquier fase: suite completa verde en esta PC, sin excepciones |
| E10 | Prueba que no prueba | regex sin límite con el test en verde; `verificar.json` miraba el Worker y no el `sw.js`, que era donde estaba el bug; test inestable T11 | Errores sembrados a propósito (mutación): la puerta exige que atrapen ≥ 90 % |
| E11 | Las pruebas tocaron la PC del dueño | mis clics de prueba abrían ventanas del correo de Windows (3/12) | Pruebas con salidas bloqueadas (sin `mailto:` real); guardia en el arnés |
| E12 | Varias sesiones escribiendo a la vez | un hook frenó una sesión; 3 archivos que «revertían» arreglos (25/11); memorias contradictorias | Una sola sesión escribe; el resto lee. Estado en un solo archivo corto |
| E13 | Instaló herramientas de terceros sin pedido | Ruflo, ECC (412 skills), OmniRoute, Strix sin Docker | Ficha `decision-del-dueno` antes de instalar |
| E14 | Delegó a modelos gratis y la salida se inventó | 3 de 4 fallaron: plazo legal inventado, archivos fuera de lista | Salida delegada = dato; se verifica con el código real |
| E15 | Más proceso que producto | 94 de 302 commits son `docs` (31 %); solo 34 son `feat` (11 %); ciclo de 12 etapas, 5 puertas, 20 tipos de prueba, 13 fases M0-M12 | Tope de documentación por fase; la continuidad no pasa de 20 KB |
| E16 | El plan no cabía en el plan de uso | cortes por límite (24/11, dos veces); semanal en 89 % (4/12); extra gastado US$60,88 de 60 | Presupuesto de uso por iteración y freno automático |
| E17 | Un solo archivo de 298 KB que nadie puede tocar en paralelo | «una sola fase escribe `index.html` a la vez» | Arquitectura con módulos chicos y dueños claros |
| E18 | Pedidos que vuelven al resumir | `CLAUDE.md`: pedidos viejos reaparecen; estado repartido entre memoria, tarjetas y worktrees | Un solo «pedidos abiertos» en `main` |
| E19 | Interpretó lo ambiguo en vez de preguntar | «Se lee como "sacarla de Planear" (a confirmar)» | Lo ambiguo y visible se muestra antes con una captura |
| E20 | Revisó sin ejecutar | «No ejecuté los tests ni Semgrep… tomo lo que dice la doc» (4/12) | La revisión corre los comandos; si no puede, no cuenta |

## 3. Evolución e involución (lo que mejoró y lo que empeoró)

**Evolución (hay que conservarlo, es lo valioso):**

- Pruebas: 395 archivos versionados, 560 tests pasando en M12, regresión visual (20 capturas), accesibilidad (axe), humo en 3 motores.
- Cuentas vigiladas: comparador JS contra Python exacto, **10.640 casos (237 reales), 0 sin explicar**; cifras de control de las 3
  escapadas iguales en JS, Python y Rust ($2.510.646 / $3.038.391 / $2.045.832).
- Errores sembrados: 20 de 20 atrapados (empezó en 16 de 20).
- Datos reales ya disponibles: 481 lugares en D1, 1646 estaciones, 4 rutas OSRM, 63 precios de colecciones.
- Un error real que solo los datos reales mostraron: **PN-NOCHES** (el precio «por N noches» se tomaba como precio de una noche).
- Seguridad: `safeUrl`, `esc()`, Semgrep, revisión con `security-auditor`.

**Involución (hay que NO repetirlo):**

| Qué | Dato |
|---|---|
| Tamaño | `index.html` pasó de 140.138 a 297.799 bytes (×2,1) en 26 días, siempre en un solo archivo |
| Proceso sobre producto | 31 % de los commits son documentación; `continuidad.md` llegó a 166 KB |
| Misma falla, tres «listo» | 27/11, 3/12 y 5/12: enlaces, tope de IA, mapa en blanco, flujo de reserva. El 5/12 el dueño mandó 10 puntos (D1 a D10) |
| Lo medible quedó bloqueado por trámite | WebAssembly y TypeScript «no medidos» por esperar ficha; se decidió sin medir |
| Un día de Rust sin cambio de decisión | Resultado válido, pero confirma que se optimizó la parte que no fallaba |
| Primero se construye, después se audita | `auditoria-3-12-plan` fue **después** de construir (lección #6) |
| La app depende de red e IA para lo básico | el tope de 30 consultas/día dejó la app «sin funcionar» |

## 4. La causa raíz, en una frase

**Se midió lo que era fácil de medir (el código) y no lo que el dueño usa (la app viva, en su celular, con sus datos).**
El plan nuevo invierte el orden: primero se define y se automatiza «cómo se ve una app lista», y recién después se construye.

## 5. Qué hay que decidir en el plan (y cómo se decide)

1. **Lenguaje y arquitectura:** no por opinión; por una prueba comparativa con los mismos datos reales y las mismas 3 cifras de
   control. Candidatos mínimos: JS/TS con módulos (continuar), TypeScript + framework liviano, Rust→WASM para el núcleo,
   Dart/Flutter, Kotlin. Se mide: exactitud, peso, tiempo de primer uso, esfuerzo de agregar una moneda, esfuerzo de arreglar un enlace.
2. **Análisis de datos:** DuckDB, Polars y Python exacto (`fractions`) como herramientas de **desarrollo**, no del sitio.
3. **«Lista para publicar»:** una puerta única en un script, con criterios medibles (ver la skill `bucle-hasta-publicar`).
