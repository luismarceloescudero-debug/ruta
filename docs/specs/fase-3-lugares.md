# Spec: fase 3, lugares por niveles y Tips como filtro (D6, D4) + importador de ruta-2027

**Objetivo.** Una pantalla «Lugares» que se recorre por niveles (dónde → provincia si hay → tipo → lista) con migas de pan, con
«Tips» como un filtro (no como una pantalla aparte), y un importador que trae los 79 lugares de ruta-2027 sin perder ninguno.

## Qué datos hay de verdad (verificado el 10/12 en `d1-lugares.json`)

79 registros con solo 3 campos: `tipo` (5 valores), `region` (5 valores), `precio` (texto libre). **No hay nombre, provincia
ni contacto.** Por eso la app no inventa nombres: el título de cada lugar sale del tipo y el precio, y el nivel «provincia» solo
aparece si algún lugar la trae (los datos públicos de demostración sí). Los precios son texto libre en varias formas: con símbolo `$` (con o sin espacio, con miles con punto, con punto final), con `USD` o `CLP`, con dos
importes en una frase, con «desde», con comentarios entre paréntesis y vacíos. Las pruebas usan textos inventados con esas mismas formas.

## Criterios de éxito (medibles)

| # | Criterio | Cómo se mide |
|---|---|---|
| L1 | Entradas == salidas + descartados; descartados = 0 con los 79 reales y, si algo se descarta, queda en `avisos` con motivo | test del importador + `tools/importar-lugares.mjs` sobre `privado/datos-reales` (P03) |
| L2 | Cada precio se lee a centavos enteros por moneda (`$`/ARS, USD, CLP); varios importes en un texto salen todos; texto vacío = `sin_precio`; texto sin importe legible = `no_entendido` con el original. Nunca 0 ni un número inventado | test con los 9 formatos reales (inventados con la misma forma) |
| L3 | `tipo` y `region` fuera de la lista cerrada **no se descartan ni se arreglan**: el lugar queda en «Para revisar» con el problema escrito | test |
| L4 | Árbol: la suma de los hijos de cada nodo == el total del nodo; ninguna lista queda a más de 3 toques de la entrada «Lugares» | test sobre los 79 y sobre los de demostración |
| L5 | Migas: desde cualquier nivel, cada ancestro está a 1 toque y la miga dice dónde estás | test del modelo + captura |
| L6 | Filtro Tips: con el filtro puesto solo se ven lugares `tipo = tip`, el conteo de cada nodo se recalcula, y al sacarlo vuelve todo | test |
| L7 | Cada lugar lleva `fuente` y `nivel` de certeza (`supuesto`, `reel`, `manual`, `publicado`, `confirmado`) y la pantalla los muestra | test + captura |
| L8 | Importar a mano un archivo con la forma de ruta-2027 desde la pantalla (sin red) usa el mismo importador y muestra «79 de 79, 0 descartados» | test + captura |
| L9 | A 390 px sin scroll horizontal; botones ≥ 44 px; claro y oscuro legibles; el catálogo está en la precarga del service worker (sin red anda) | `celular.py`, `sin_red.py`, capturas |
| L10 | Ningún dato real del dueño en el repo público | `tools/nada_privado.py` |
| L11 | Ningún archivo de `src/` pasa de 300 líneas | `tools/tamanos.mjs` |

## Ampliación del 11/12: pistas (decisión del dueño)

El dueño decidió: lo que viene de reels, reseñas de youtubers o cualquier enlace **no es un lugar: es una pista para investigar**. Un
lugar real tiene nombre (y con el tiempo vendrá de OpenStreetMap, fase propia con su ficha). Una pista no tiene nombre todavía.

| # | Criterio | Cómo se mide |
|---|---|---|
| L12 | Un registro con `nombre` es `lugar`; sin nombre es `pista`. Los 79 de ruta-2027 son pistas (nivel `reel`) y siguen siendo 79 | test |
| L13 | Enlaces de cualquier sitio: solo `https`, sin usuario ni clave; se guarda el host y la fuente (`instagram`, `youtube`, `otro`). Un enlace que no sirve **no se descarta**: el registro queda en «Para revisar» con `enlace_invalido` | test |
| L14 | Pasar una pista a lugar pide nombre (vacío = error); queda nivel `manual`, conserva sus enlaces y suma los nuevos | test |
| L15 | La pantalla separa «Lugares» y «Para investigar» con sus cantidades; el filtro Tips y las migas valen en las dos; agregar una pista a mano (enlace, nota, tipo, región, precio) y pasarla a lugar anda sin red | test del modelo + capturas |
| L16 | Todo enlace mostrado pasa por `safeUrl`, que ahora acepta cualquier host `https` solo si se lo pide (`hosts = null`); `javascript:`, `http:` y claves en la URL siguen rechazados | test |

## Ampliación del 11/12 (2): importar la colección de Instagram del dueño (D18)

El dueño entregó su exportación oficial de Instagram (`saved_collections.json` y `saved_posts.json`). Trae, por cada reel guardado: enlace, descripción,
cuenta dueña y la colección donde lo puso. Es **dato propio del dueño: vive solo en `privado/`** (ignorado por git) y en su equipo; el repo solo lleva
el código y pruebas con datos inventados. No se hace scraping: se lee el archivo que el dueño exportó.

| # | Criterio | Cómo se mide |
|---|---|---|
| L17 | Los textos del export (doble codificados: «DescripciÃ³n») se arreglan; un texto que no se puede arreglar queda como estaba, nunca roto ni vacío | test |
| L18 | Se importan solo las colecciones pedidas (por defecto Escapadas, Para viajar, Excursiones y Restobar); cada reel guardado da **una** pista aunque esté en dos colecciones (se suman las colecciones); entradas = pistas + descartadas con aviso | test |
| L19 | `tipo` y `region` se deducen **solo** por reglas escritas (colección y palabras de la descripción); sin regla que aplique quedan vacíos y la pantalla los muestra en «Para revisar». Nada se adivina | test |
| L20 | El precio sale de un importe con moneda dentro de la descripción (nunca de un número suelto, como un teléfono); sin importe queda sin precio | test |
| L21 | La pista conserva: enlace al reel, enlace al perfil de la cuenta, cuenta, nota (descripción recortada) y colecciones; no inventa nombre de lugar (la cuenta no es el lugar) | test |
| L22 | `node tools/importar-instagram.mjs <carpeta-export>` informa cuántas entró, cuántas por tipo y región y cuántas quedan para revisar, y escribe `privado/catalogo-instagram.json` | corrida con el export real |

## Invariantes

1. Plata en centavos enteros (`Number.isSafeInteger`), sin coma flotante; moneda siempre explícita.
2. Dato desconocido = error visible en la pantalla, nunca un valor por defecto.
3. El importador no pierde, no duplica y no cambia el orden de los datos de entrada.
4. Sin IA, sin red salvo la que ya usa la app.

## Casos borde

Precio con punto final (`$ 18900.`); miles con punto (`$25.000`); espacio tras el símbolo (`$ 7.500`); dos monedas en un texto;
la palabra «desde»; región nueva o tipo nuevo; lista vacía; entrada que no es lista; registro que no es objeto; campos con
espacios sobrantes.

## Fuentes y nivel

- Datos reales: `privado/datos-reales/d1-lugares.json` (ruta-2027, guardados desde reels; el precio es lo que dice el reel):
  nivel `reel`. No se suben al repo (ver `docs/fichas.md`, ficha de datos de lugares).
- Datos de demostración del repo (`public/datos/catalogo.json`): inventados, nivel `supuesto`, con la misma forma.

## Fuera de alcance

Nombres y contactos de los lugares (hay que leer la base D1 o exportar la colección: plan K.10), verificación de veracidad
(fase D), favoritos (fase 5), reservar y contactar (fase 4).
