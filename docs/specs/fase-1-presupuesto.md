# Spec: Fase 1, presupuesto completo (D10, D1)

Plan: `docs/01-plan-maestro.md` sección G, fila 1. Parte de `docs/specs/app-completa.md` (C1-C11 siguen valiendo) y no
rompe nada de lo hecho: toda entrada vieja (sin vehículo, sin fecha) da **exactamente** los mismos importes que antes.

## Qué se agrega

1. **Vehículo con consumo.** 5 tipos (`chico`, `mediano`, `suv`, `camioneta`, `diesel`), cada uno con litros cada 100 km y
   combustible (nafta o gasoil). Sin vehículo en la entrada = `mediano` (9 L/100 km, el valor de la fase 0).
2. **Fechas que afectan la temporada.** La salida (`desde`, `AAAA-MM-DD`) fija la temporada de **cada noche** en destino:
   alta (15/12 al 28/2 y 13/7 al 31/7), baja (1/5 al 30/6 y 1/9 al 15/11) o media (el resto). El alojamiento se multiplica por
   1,30 / 1,00 / 0,85 noche por noche. Sin fecha = todo media. Feriados largos y Semana Santa: **no incluidos** (queda dicho).
3. **IPC.** Las tarifas están a una fecha (`FECHA_TARIFAS`). Si el viaje sale meses después, se suma **una fila visible**
   «Inflación esperada» = el total a precios de hoy × ((1 + IPC mensual)^meses − 1). El IPC viene de un archivo con fuente y
   fecha (`public/datos/ipc.json`, serie «Inflación mensual» del BCRA). La fila entra al rango con incertidumbre propia, así el
   rango se ensancha cuanto más lejos es el viaje.
4. **Rango con probabilidad.** Además de mínimo / probable / máximo, cada propuesta con presupuesto del usuario dice **qué
   probabilidad hay de que entre**: se toma una distribución triangular entre mínimo, probable y máximo (supuesto declarado).
5. **Monedas y cotizaciones reales.** `cotizaciones.json` pasa de ejemplo a datos del BCRA (nivel `publicado`, con fecha),
   traídos por una herramienta fuera de la app (`tools/traer_datos.py`). Cotización vieja (más de 3 días) = aviso en pantalla,
   nunca se oculta. Moneda fuera de ARS/USD/CLP = error visible.

## Criterios de éxito (medibles)

| # | Criterio | Cómo se mide |
|---|---|---|
| F1 | Las 3 cifras de control (2.510.646 / 3.038.391 / 2.045.832) y 0 diferencias sin explicar en el oráculo | `node tools/comparar.mjs privado/datos-reales --harness src/harness.mjs` |
| F2 | Compatibilidad: sin `vehiculoId` ni `desde` el motor da los mismos importes de la fase 0 (litros = 9 por 100 km) | test unitario con valores fijos escritos a mano |
| F3 | Consumo: los litros de cada vehículo son `ceil(2 × km × L100 / 100)`; a más consumo, nunca menos nafta (misma entrada) | test + propiedad fast-check |
| F4 | Vehículo diésel usa gasoil y el rubro de la fila es `gasoil`; el resto de vehículos, `nafta`; ambos con incertidumbre declarada | test unitario |
| F5 | Temporada: una estadía toda en alta cuesta más que la misma en media y esta más que en baja; el factor se calcula noche por noche con fechas reales (fin de año, bisiesto) | tests con fechas a mano |
| F6 | IPC: con 0 meses no hay fila de inflación; con k meses la fila vale `round(base × ((1+m)^k − 1))` en bigint exacto y crece con k | test + propiedad |
| F7 | Fechas o IPC malos dan error con código (`fecha_invalida`, `fecha_fuera_de_rango`, `ipc_faltante`, `ipc_invalido`, `vehiculo_desconocido`), nunca un número | test unitario |
| F8 | El total sigue siendo la suma exacta de sus filas en centavos enteros y el núcleo acepta todas las filas (C2 y C3) con vehículo, fecha e IPC | propiedad fast-check, 300 entradas |
| F9 | La probabilidad de entrar es un entero 0 a 100, es 0 con presupuesto ≤ mínimo, 100 con presupuesto ≥ máximo, y no baja al subir el presupuesto | propiedades fast-check |
| F10 | Moneda desconocida (`EUR`, vacío, minúscula) = error visible en pantalla, nunca pesos | test de `mostrar` y de `aMoneda` |
| F11 | Cotización de más de 3 días = aviso; de hoy = sin aviso; fecha ilegible = aviso | test unitario |
| F12 | Cada dato nuevo tiene ficha en `docs/fichas.md` con fuente, fecha y nivel; ningún dato nuevo se sube sin fuente | puerta P16 + revisión |
| F13 | El dueño ve capturas de celular y compu en claro y oscuro y da el visto bueno antes de publicar | H1 |

## Invariantes

- Plata en centavos enteros, `bigint`, redondeo half-up **una vez por fila**; la inflación es su propia fila redondeada una vez.
- Dato desconocido = error con código. Nunca `|| 0`.
- Todo importe nuevo declara su origen y su rubro está en la tabla de incertidumbre (núcleo y oráculo, iguales).
- Las funciones nuevas son puras: reciben la fecha de hoy como argumento; no leen el reloj.

## Datos nuevos y su nivel de certeza

| Dato | Valor | Nivel |
|---|---|---|
| Cotización USD y CLP | BCRA, Estadísticas Cambiarias v1.0 (`tipoCotizacion`), probada en vivo el 10/12/2026 | `publicado` |
| IPC mensual | BCRA, serie «Inflación mensual» (id 27), 2,2 % al 31/10/2026, probada en vivo el 10/12/2026 | `publicado` (la proyección hacia adelante es `supuesto`) |
| Consumo por vehículo | Valores típicos redondeados, **sin fuente verificada** | `supuesto` |
| Temporadas y sus factores | Criterio propio, **sin fuente verificada** | `supuesto` |
| Precios por litro, alojamiento, comida, etc. | Los de la fase 0 (sin cambios) | `supuesto` |

## Fuera de alcance

Precios reales de combustible (dataset de Energía: 404 hoy, ver `docs/02`), alojamiento real (fase 4 y K), feriados y Semana
Santa, ruta por camino (fase 2, otra sesión).
