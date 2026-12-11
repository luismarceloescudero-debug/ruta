# Pedidos del dueño (único archivo; puerta P14)

Cada pedido tiene un número D, el texto casi literal y un estado: `abierto`, `en curso`, `hecho`, `descartado` o
`esperando al dueño`. Los pedidos no viven en ningún otro archivo.

| ID | Pedido (casi literal) | Estado |
|---|---|---|
| D1 | «Sin “Para tus fechas”»: planear muestra solo lo que el dueño pidió armar | abierto |
| D2 | Mapa en blanco: que el mapa siempre tenga ruta y teselas | abierto |
| D3 | Tope de IA: nada básico depende de IA ni de red | en curso |
| D4 | Tips ≈ Lugares: Tips como filtro de Lugares | hecho (fase 3: botón «Solo Tips» en las dos pestañas) |
| D5 | Favoritos de presupuestos con aviso si la cuenta cambió | abierto |
| D6 | Lugares por niveles (región, provincia, tipo, actividades) | hecho (fase 3: región → provincia si hay → tipo, migas, ≤ 3 toques; la actividad es el tipo «Experiencias») |
| D7 | Ruta sin errores y enlace a la publicación de reserva | en curso |
| D8 | Contacto (WhatsApp, Gmail, Instagram) sin envío automático | abierto |
| D9 | Reservar abre la publicación con fechas y personas | en curso |
| D10 | Cálculos sin errores, con cifras de control exactas | en curso |
| D11 | Repo público y de código abierto; con y sin red; carga manual de todo dato | en curso |
| D12 | Búsquedas, precios y recomendaciones verificadas; 3 opciones por presupuesto | esperando al dueño |
| D13 | Recorte de alcance (sin IA, login, APK ni Reels): elegir alternativa | esperando al dueño |
| D14 | App completa: portada viva (ruta en la montaña, día/noche, clima), formulario con calendario y destinos por país/región/provincia, 3 presupuestos Económico/Medio/Confort, tema claro/oscuro, color y animación | hecho en local, falta visto bueno (spec: `docs/specs/app-completa.md`) |
| D15 | Ruta en un mapa real (calles, pueblos, ruta por camino), 100 % realista y funcional | esperando al dueño: necesita datos de mapa y un servicio de rutas (ver continuidad) |
| D16 | Clima en vivo y ubicación en tiempo real en la portada | esperando al dueño: servicio externo de clima, permiso de ubicación y ficha |
| D17 | Los reels, reseñas de youtubers y cualquier enlace son **pistas para investigar**, no lugares; los lugares reales vienen de OpenStreetMap | en curso: pistas hechas (fase 3); **OpenStreetMap: abierto** (fase propia con ficha, extracto Geofabrik de Argentina 418 MB, ODbL) |
| D18 | Ponerle nombre a las 79 pistas de ruta-2027 | en curso: el dueño entregó su exportación de Instagram (11/12): **449 pistas importadas** con cuenta, enlace y colección. Las 79 viejas no traen enlace: se cruzan solo si coincide un código (5 de 21 coinciden); el resto queda como pistas. Falta el nombre real del lugar |
| D19 | Poder corregir tipo, región y nombre de una pista desde la pantalla (175 de 449 quedan «Para revisar» porque ninguna regla alcanzó) | abierto |
