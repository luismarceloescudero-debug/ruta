# Spec: Fase 1b, feriados y Semana Santa en la temporada

Continúa `docs/specs/fase-1-presupuesto.md` (F1-F13 siguen valiendo). Antes quedaban fuera de alcance.

## Reglas

1. **Día no laborable** = sábado, domingo, feriado de la lista, Jueves Santo o Viernes Santo.
2. **Fin de semana largo** = racha de 3 o más días no laborables seguidos. (Un fin de semana solo son 2.)
3. Una **noche** (la que empieza el día `d`) es de **temporada alta** si el día `d + 1` está en un fin de semana largo; además de las
   reglas de la fase 1 (que siguen). Ejemplo: feriado lunes → noches de viernes, sábado y domingo. Semana Santa (jueves a domingo)
   → noches de miércoles a sábado.
4. **Semana Santa se calcula** (Pascua gregoriana, algoritmo de Meeus/Jones/Butcher) para cualquier año: no depende de datos.
5. **Feriados** vienen de `public/datos/feriados.json` (fuente abierta, con fecha y nivel). Si el viaje toca un año **sin lista**,
   el motor NO inventa: usa solo Semana Santa y las reglas fijas, y el resultado trae `feriados.sinDato` con los años que faltan
   para que la pantalla avise.
6. Sin lista de feriados y sin tocar Semana Santa, el resultado es **exactamente** el de la fase 1.

## Criterios de éxito (medibles)

| # | Criterio | Cómo se mide |
|---|---|---|
| G1 | Pascua correcta: 2024 = 31/3, 2025 = 20/4, 2026 = 5/4, 2027 = 28/3, 2028 = 16/4 | test a mano |
| G2 | Propiedad: la Pascua cae siempre en domingo, entre el 22/3 y el 25/4, en 1900-2200 | fast-check |
| G3 | Regla de noches: lunes feriado, viernes feriado, martes con puente, feriado a mitad de semana, Carnaval y Semana Santa con fechas reales | tests a mano |
| G4 | Sin lista, con o sin `feriados`, una estadía lejos de Semana Santa da lo mismo que en la fase 1 | test + oráculo + F1-F13 intactos |
| G5 | Estadía que toca Semana Santa cuesta más que la misma una semana antes (mismo alojamiento) | test |
| G6 | Año sin lista = `feriados.sinDato` con ese año; con lista = vacío; lista mal formada = error `feriados_invalidos`, nunca un número | tests |
| G7 | `feriados.json` tiene forma válida, fuente, fecha de descarga y nivel; el script no pisa el archivo si la fuente falla | test de datos + prueba del script |
| G8 | El total sigue siendo la suma exacta de sus filas (C2, F8) con feriados | propiedad fast-check |
| G9 | Ficha en `docs/fichas.md` y el dueño ve capturas antes de publicar (H1) | puerta P16 + H1 |

## Datos

| Dato | Fuente | Nivel |
|---|---|---|
| Feriados nacionales | `api.argentinadatos.com/v1/feriados/AAAA` (código MIT, repo `enzonotario/argentinadatos.com`), probada en vivo el 10/12/2026: 2026 y 2027 sí, 2028 da 404 | `publicado`. Las fechas «trasladables» de años futuros son las de calendario: el Gobierno puede moverlas |
| Semana Santa | Algoritmo de Pascua | `estimado` (cálculo exacto, no dato cargado) |
| Efecto en el precio | Alta = ×1,30 del alojamiento (igual que la fase 1) | `supuesto` |

## Fuera de alcance

Feriados provinciales y de otros países (Chile, Uruguay, etc.), vacaciones escolares por provincia.
