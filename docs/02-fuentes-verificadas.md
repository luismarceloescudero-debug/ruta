# Fuentes verificadas (10/12/2026)

Reemplaza la tabla K.1 del plan. Pedido del dueño: **verificar antes de mencionar**. Cada fila dice cómo se supo:

- **PROBADO**: lo pedí en vivo desde esta PC y miré la respuesta.
- **LEÍDO**: lo leyó un agente en la página oficial (cita corta).
- **BÚSQUEDA**: solo resumen de un buscador o de terceros; **no cuenta como verificado**.
- **NO SE PUDO**: se intentó y falló.

## Datos que la app necesita

| Dato | Fuente | Estado | Qué se sabe | Decisión |
|---|---|---|---|---|
| Cotizaciones (USD, CLP, BRL, EUR, UYU) | API del BCRA, `api.bcra.gob.ar/estadisticascambiarias/v1.0/Cotizaciones` | **PROBADO** | HTTP 200 sin token ni clave; fecha 2026-12-09; 39 monedas; USD 1625, CLP 1,588, BRL 285,4, EUR 1766,7, UYU 39,3. La respuesta **no trae cabeceras de límite de uso** | **Fuente principal.** Aviso legal del BCRA (**LEÍDO**, `bcra.gob.ar/aviso-legal`): reutilización «con fines informativos, educativos o académicos», citar la fuente, **«no está permitido utilizar los contenidos con fines comerciales»**, y «no garantiza» disponibilidad de la API. Sirve para una app abierta y sin fines de lucro; si algún día cobra, se vuelve a consultar. El manual PDF no se pudo leer: **límites de uso sin verificar** |
| Cotizaciones, respaldo | DolarApi (`dolarapi.com`), código MIT | **PROBADO y LEÍDO** | Responde hoy (dólar oficial venta 1650). «No hay un máximo numérico estricto»; pide una consulta cada 3 horas por serie. **La licencia MIT es del código, «no cubre las series»**; las series vienen de terceros sin nombrarlos. Chile: dólar, euro y real; no dice CLP | **Respaldo** si el BCRA falla, marcado `nivel: publicado`. Nunca como fuente única |
| Cotizaciones, no usar | Bluelytics (AGPL-3.0) | **LEÍDO** | Toma los valores de Ámbito, DolarHoy, El Cronista e Infodolar (sitios de terceros); no declara límites ni licencia de los datos | **Descartada**: republica datos de otros sin licencia clara |
| Combustible | datos.gob.ar, «Precios en surtidor, Res. 314/2016» | **NO SE PUDO** | Las URL del dataset dan **404** hoy y el buscador del propio portal (API CKAN) devuelve **0 resultados** para «surtidor». La búsqueda web decía «sin licencia declarada» y «actualización cada hora»: **BÚSQUEDA, sin confirmar** | **Carga manual** hasta encontrar el dataset vigente y su licencia. Pendiente de la próxima sesión |
| Lugares (restaurantes, alojamientos, camping, estaciones) | OpenStreetMap, ODbL | **LEÍDO** | Geofabrik publica el extracto de **Argentina (418 MB)** y de **Chile (337 MB)**, «ODbL 1.0», con datos de hace ~16 horas. Overpass: guía de uso de ~10.000 consultas y ~1 GB por día, con rechazos 429/504, y recomienda un volcado para uso masivo | **Cómo lo hace el recolector:** baja el `.pbf` de Geofabrik, lo filtra **en local** con `osmium tags-filter` (hotel, restaurante, camping, surtidor) y publica un archivo chico por región. **Cero consultas a Overpass.** No trae precios ni calificaciones. Falta probar el flujo completo |
| Precio y rango en Google | Google Places API (nueva) | **LEÍDO** | `priceRange` y `priceLevel` **existen**, en el nivel **Enterprise**: 1.000 llamadas gratis por mes y luego US$ 20 por 1.000 (Place Details). **No se puede guardar** nombre, dirección ni reseñas; `place_id` sí «indefinidamente»; latitud y longitud, 30 días. Qué significan esos precios (por persona, por noche, promedio): **no figura en lo leído**. Si se pueden mostrar sobre un mapa que no es de Google: la página de políticas no lo dice; un buscador afirma que está prohibido; **no leí los Términos** | **No sirve como base** de una app que tiene que andar sin red: cada uso es una llamada paga y los datos no se guardan. Queda el enlace «Ver en Google Maps» |
| Cómo hace Google Hotels | Ayuda de Google Hotel Center | **BÚSQUEDA** (páginas de Google, resumidas) | Los precios los mandan **socios** (hoteles, agencias online y metabuscadores) por *feeds*, con una política de exactitud, y Google «los pide en vivo» si el dato está viejo | No se «salta» nada: tiene **contratos**. Una app personal no los tiene |
| Booking, afiliarse | `booking.com/affiliate-program/v2` | **LEÍDO** | El botón «Register» lleva a **CJ** (`cj.com/en-gb/publisher/partners/booking.com`). La página **no dice** comisión, requisitos ni si Argentina entra. Terceros hablan de 25 a 40 % de la comisión de Booking: **BÚSQUEDA** | Enlace listo para aplicar; **la comisión se ve recién al registrarse** |
| Booking, API de precios | `developers.booking.com/demand` | **LEÍDO** | Pide ser «Managed Affiliate Partner»; el acceso lo da un *account manager* «after signing the agreed contract» | **No disponible** para una persona sin ese contrato |
| Airbnb | Ayuda de Airbnb | **LEÍDO** parcial | La página leída son los términos de la API (actualizados 15/10/2025); no habla de un programa de afiliados abierto. Un buscador resume que «no acepta solicitudes» (**BÚSQUEDA**) | **Sin vía legal automática** |
| Hotellook (Travelpayouts) | Soporte de Travelpayouts | **BÚSQUEDA** | Cerrado el 20/10/2025 | Descartado |
| WhatsApp automático | Documentación de Meta | **BÚSQUEDA** | Para escribirle primero a un negocio por la API oficial hacen falta opt-in y plantillas aprobadas | Solo enlace `wa.me` con el texto armado; lo envía el dueño con un toque |
| Reels | Instagram Graph API (hashtag) | **BÚSQUEDA** | Cuenta business, revisión de Meta, 30 hashtags por 7 días | Sin descubrimiento automático |
| Dominio `condorlabs.com.ar` | — | **NO SE PUDO** | No responde por HTTPS (código 000) y el DNS de 1.1.1.1 no contestó desde esta PC | No sé si está configurado. Hay que confirmar que es tuyo y cuál subdominio usar |

## Tu colección, hoy

- `d1-lugares.json`: 79 registros con **solo** `tipo`, `region` y `precio` (texto). **Sin nombre, sin enlace, sin contacto.**
- `precios-ig.json`: 21 entradas con el código del post de Instagram, tipo, precio (texto) y región. Sin nombre ni contacto.
- Con eso **no se puede** filtrar «lo mejor al menor costo» ni armar contactos. Falta una de dos cosas: leer la base D1 (solo lectura) por si ahí están el nombre, el enlace y el contacto, o que exportes la colección. **No se hizo scraping de Instagram.**

## Pendiente de verificar (próxima sesión)

1. Manual PDF del BCRA: límites y términos de la API (leerlo con un extractor de PDF).
2. Dataset vigente de precios de combustible y su licencia.
3. Términos de servicio de Google Maps Platform (sección sobre mapas que no son de Google).
4. Si la PWA instalada recibe enlaces compartidos desde Instagram en el celular del dueño.
5. Términos de Booking, Airbnb e Instagram sobre acceso automático (no se leyeron).
6. Marco legal argentino para mensajes comerciales automáticos y datos personales de contactos.

## Agregado (10/12, noche)

| Dato | Fuente | Estado | Qué se sabe | Decisión |
|---|---|---|---|---|
| Combustible, valor general | [Vialidad Nacional, pagos de transporte de cargas](https://www.argentina.gob.ar/transporte/vialidad-nacional/transporte-de-cargas/pagos) (la pasó el dueño) | **LEÍDO** | Publica un valor general: «Nafta especial $ 2.127 $/L, Diesel 500 $ 2.288 $/L». **No** hay precio por estación ni por provincia, ni peajes, ni archivo descargable, ni licencia declarada. La fecha del valor no figura en lo leído | Sirve como **referencia nacional** (`nivel: publicado`, con la fecha en que se leyó), nunca como precio de una estación. El precio por estación sigue sin fuente verificada |
| Dominio `condorlabs.com.ar` | Declaración del dueño | **DICHO POR EL DUEÑO** | Lo compró en NIC.ar; no responde por HTTPS ni DNS desde esta PC porque falta configurarlo | Se configura (ver sección L del plan). Cómo delega NIC.ar hoy: **sin verificar** |
