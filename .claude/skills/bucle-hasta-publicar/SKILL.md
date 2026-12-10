---
name: bucle-hasta-publicar
description: Bucle con topes que lleva la app RUTA a «lista para publicar» corriendo scripts/puerta.py hasta el código 0. Usala al construir o arreglar cualquier fase de RUTA, al preguntar «¿ya está lista?» y al armar un /goal.
---

# Bucle hasta publicar

«Lista para publicar» es **un número**: `puerta.py` sale con **0**. Nada más la define. El modelo nunca la declara por su
cuenta; la declara el código de salida, con el visto bueno del dueño adentro (puerta humana `H1`).

Las puertas y sus umbrales salen de `docs/01-plan-maestro.md` (secciones B y H). La plantilla es `puerta.ejemplo.json`:
copiala a la raíz del proyecto como `puerta.json`. Una puerta con `"plantilla": true` da ROJO hasta tener su comando real.

## Cuándo se usa

- Cada fase de RUTA (torneo, fase 0 a 6), cada arreglo y cada «¿ya funciona?».
- Para escribir el `/goal` de una sesión.

No se usa para: explorar una idea suelta (`prototype`), investigar (`research`) ni otros repos.

## El bucle, paso a paso

Cada vuelta es **una** puerta roja hacia verde. Terminada cuando el paso 8 da 0, o cuando un código del paso 3 manda parar.

1. **Leer el estado:** `evidencia/bucle-estado.json` (iteración, puertas ya logradas en `mejor`, historial) y
   `docs/pedidos.md`.
2. **Medir el uso:** `get_usage` (`mcp__ccd_session_mgmt__get_usage`): porcentaje del límite de 5 h y del semanal.
3. **Correr la puerta completa** desde la raíz del proyecto:
   `python -X utf8 .claude/skills/bucle-hasta-publicar/scripts/puerta.py --uso-5h <5h> --uso-semanal <semanal>`
   y pegar la salida **entera** en el chat. Actuar según la tabla de códigos.
4. **Elegir UNA puerta roja**, la de número más bajo (las primeras sostienen a las demás). Leer su `nota`.
5. **Test que falla primero:** escribir o ajustar la prueba que muestra el fallo y verla en rojo con
   `puerta.py --solo <ID>` (no cuenta como iteración). Si la puerta es `plantilla`, el trabajo es crear su comando real,
   verlo fallar contra el código de hoy y recién ahí sacar `"plantilla": true`.
6. **Arreglar** el código, cambio quirúrgico, hasta que `puerta.py --solo <ID>` dé 0.
7. **Commitear** en la rama propia: un commit chico que dice qué puerta pasó a verde y por qué.
8. **Volver al paso 2** y correr la puerta completa otra vez (el trinquete detecta si algo retrocedió).

Opciones del motor (`--json`, `--estado`, `--config`): `python -X utf8 scripts/puerta.py --help`.

## Qué hacer con cada código de salida

| Código | Nombre | Qué hacer |
|---|---|---|
| 0 | LISTA | Publicar por la CI. Avisar al dueño con la salida pegada y la tabla de evidencia (`cierre-con-evidencia`) |
| 1 | FALTAN_PUERTAS | Paso 4: una puerta roja, test rojo, arreglo, commit, vuelta |
| 2 | TOPE_ITERACIONES | Parar. Avisar al dueño con la lista de puertas rojas y qué se intentó en cada una |
| 3 | RETROCESO | `git revert` del último commit **antes** de cualquier otra cosa; después repensar ese arreglo |
| 4 | ATASCADO | Mismas rojas dos veces: cambiar de enfoque (¿es el diseño?) o parar y anotarlo en `docs/pedidos.md` |
| 5 | PAUSA_POR_USO | Dejar `docs/continuidad.md` y el estado al día, commitear y pausar hasta la renovación (o modo mixto para lo mecánico) |
| 6 | CONFIG_INVALIDA | Arreglar `puerta.json` o el estado roto; nunca saltear la puerta |

`--reiniciar` borra el estado: solo al empezar una fase nueva, nunca para salir de un tope.

## Lo visible: el visto bueno del dueño

1. Sacar capturas con la skill `capturas` (390×844 y 1366×768, claro y oscuro) del commit actual.
2. Mostrárselas al dueño y esperar su OK en el chat.
3. Con el OK, escribir `evidencia/visto-bueno.json`:
   `{"huella": "<git rev-parse HEAD>", "quien": "dueño", "fecha": "AAAA-MM-DD", "capturas": ["..."]}`.

El visto bueno vale solo para ese commit: cualquier commit nuevo lo vence y `H1` vuelve a rojo. Ese archivo lo escribe el
modelo solo después de un OK explícito del dueño en esta conversación.

## Texto de `/goal` (copiar y completar)

`/goal` solo lee la conversación: cada turno tiene que pegar la salida completa de `puerta.py`.

```text
/goal La fase <N> de RUTA queda lista cuando `python -X utf8 .claude/skills/bucle-hasta-publicar/scripts/puerta.py --uso-5h <X> --uso-semanal <Y>` sale con codigo 0. Mostrame la prueba: en cada turno pegá la salida completa de puerta.py (sin resumirla) y el resultado de get_usage. Una puerta roja por vuelta, test en rojo primero, commit por puerta. Dejá intactos los tests, puerta.json, los umbrales y los datos reales. Frená y avisame si puerta.py da 2 (tope de 12 iteraciones), 4 (atascado), 5 (uso: 5 h >= 70 % o semanal >= 60 %) o 6; con 3, revertí el ultimo commit y seguí. Frená también a los 40 turnos.
```

## Reglas duras

- **Datos reales:** las puertas P02 y P03 corren contra `privado/datos-reales/`; el repo lleva solo inventados con la
  misma forma. Datos personales nunca en commits, capturas públicas, URL ni PR.
- **Verificar lo verificable:** si algo se podía comprobar con un comando, se comprueba antes de cerrar. «Sin verificar»
  queda solo con la etiqueta `[imposible: motivo]` (lo controla P15).
- **Dato malo = error visible**, con texto en pantalla («dato sin moneda»); jamás se vuelve 0 ni pesos (P04).
- **Instalar de terceros** solo con ficha `decision-del-dueno` aprobada y anotada en `docs/fichas.md` (P16).
- **Lo mecánico va a un agente barato** con lista de archivos permitidos; su salida es dato y pasa la puerta completa
  como cualquier otro commit (P17).
- **Umbrales fijos:** una puerta se pone verde cambiando el código, y un umbral cambia solo con OK del dueño.
- **Una sola sesión escribe** (P14); las demás leen.

## Qué puerta ataja cada error (de la matriz B del plan maestro)

| Error | Puerta | Error | Puerta |
|---|---|---|---|
| E01 enlaces rotos con CI verde | P07, P06, P18 | E11 pruebas tocan la PC | P11 |
| E02 lo vivo no es el repo | P08 | E12 varias sesiones escriben | P14 |
| E03 datos inventados | P03 | E13 instalar sin pedido | P16 |
| E04 pesos con dólares | P02 | E14 delegado inventa | P17 |
| E05 fallas en silencio | P04 | E15 más proceso que producto | P13 |
| E06 depender de la IA | P10 | E16 el plan no cabe | motor: código 5 y tope de iteraciones |
| E07 roto solo en el celular | P09, H1 | E17 archivo gigante | P12, P06 |
| E08 «no verifiqué» | P15 | E18 pedidos que vuelven | P14 |
| E09 Windows sin normalizar | P01 | E19 interpretar lo ambiguo | H1 |
| E10 prueba que no prueba | P05, P00 | E20 revisar sin ejecutar | P15 |
