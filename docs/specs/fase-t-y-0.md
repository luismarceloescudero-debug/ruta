# Spec corto: fase T (torneo) y fase 0 (esqueleto en vivo)

**Objetivo.** Elegir con medidas la arquitectura (plan C) y publicar en vivo, por la CI, una pantalla: una de 3 escapadas, total con
rango y filas, ARS/USD/CLP, ruta en el mapa sin red y botón Reservar.

**Criterio de éxito (medible).**
- Exactitud: 0 diferencias en 10.012 casos contra `tools/oraculo.py`; cifras de control 2.510.646 / 3.038.391 / 2.045.832.
- Sin red: tras la primera carga con red, la pantalla muestra total y mapa con la red cortada.
- Fase 0: `puerta.py` en 0 salvo H1 (visto bueno del dueño), con la CI desplegando a Cloudflare Workers.

**Invariantes (tests).**
1. Total = suma de filas; min <= prob <= max.
2. Redondeo una sola vez, .5 hacia arriba, sobre enteros (bigint / i128): nunca coma flotante.
3. Dato malo (moneda, rubro u origen desconocido, centavos negativos o con coma, cotización faltante) = error con código; jamás 0 ni pesos.
4. El enlace de Reservar pasa por `safeUrl` y lleva el host esperado y las fechas.

**Casos borde.** Filas vacías; centavos 0; cotización con 6 decimales; `guardado` + `rojo` sube a 40 %; ARS a ARS; USD a CLP.

**Fuentes.** Plan `01-plan-maestro.md` (C, G, H); oráculo adaptado de ruta-2027 (`a_ars` ya no acepta monedas desconocidas).
Los datos del repo son inventados (`tools/datos_inventados.py`); los reales viven en `privado/` (ignorado por git).

**Fuera de alcance de esta spec.** Fases 1 a 6, sincronización, reels, opciones (K).
