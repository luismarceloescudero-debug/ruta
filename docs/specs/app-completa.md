# Spec: la app completa (portada + formulario + 3 presupuestos)

Pedido del dueño (10/12/2026): la pantalla del esqueleto NO es la app. Tiene que haber portada viva, formulario, calendario,
destinos por país/región/provincia, y un botón que arme 3 presupuestos (Económico, Medio, Confort), con tema claro/oscuro, color
y animación. Distinta de ruta-2027 pero con sus mínimos.

## Qué se entrega

1. **Portada**: ruta que sube a la montaña (SVG), auto que la recorre, cielo que cambia con la hora (amanecer, día, atardecer,
   noche estrellada) y con el clima (despejado, nublado, lluvia, tormenta). El clima se elige a mano y la hora sigue al reloj del
   equipo (con control para previsualizar). **Clima en vivo y ubicación real: NO en esta entrega** (ver «Fuera de alcance»).
2. **Formulario**: origen (con sugerencias), país → región → provincia de destino, transporte (Auto activo; Micro y Avión
   visibles como «pronto»), horas de manejo antes de la primera parada (1 a 12), personas (1 a 20), presupuesto opcional,
   calendario de rango (salida y regreso).
3. **Países**: Argentina (24 jurisdicciones por región) y limítrofes (Chile, Uruguay, Paraguay, Bolivia, Brasil) con sus
   regiones y provincias/departamentos/estados.
4. **Botón «Armar 3 presupuestos»** → 3 tarjetas, cada una con total, rango (mínimo/máximo), desglose por fila, noches de paso,
   kilómetros, horas, y si entra o no en el presupuesto del usuario. Monedas ARS/USD/CLP. Enlace «Reservar» por tarjeta.
5. **Tema claro/oscuro** (sigue al sistema, se puede cambiar y se recuerda). Paleta con varios colores de texto y acento por rol.
6. **Animaciones** que respetan «reducir movimiento» del sistema.

## Criterios de éxito (medibles)

| # | Criterio | Cómo se mide |
|---|---|---|
| C1 | Las 3 propuestas cumplen Económico < Medio < Confort en total | test unitario, 200 entradas válidas al azar con semilla |
| C2 | Total de cada propuesta == suma exacta de sus filas, en centavos enteros | test unitario |
| C3 | Toda fila del motor es válida para el núcleo (`rango` nunca da error) | test unitario, mismas 200 entradas |
| C4 | Más horas de manejo por día nunca aumenta las noches de paso | test unitario |
| C5 | Mismo origen y destino, personas o noches fuera de rango, lugar inexistente → error con código, nunca un número | test unitario |
| C6 | Hay fila de «cruce de frontera» si y solo si cambia el país | test unitario |
| C7 | Sin internet: formulario, 3 presupuestos y mapa andan; 0 llamadas externas salvo Reservar | `sin_red.py`, `guardia.py` |
| C8 | LCP ≤ 2500 ms (celular, CPU 4x, 4G lenta), CLS ≤ 0,1, 0 botones táctiles < 44 px | `celular.py` |
| C9 | 0 errores de consola con la CSP del Worker (sin estilos en línea) | `celular.py`, `sin_red.py` |
| C10 | Peso inicial ≤ 120 KB gzip; ningún módulo de `src/` pasa de 300 líneas | `tamanos.mjs` |
| C11 | El dueño ve capturas de celular y compu en claro y oscuro y da su visto bueno ANTES de publicar | H1 |

## Invariantes

- Plata en centavos enteros, cuentas con el núcleo (`bigint`); redondeo una sola vez.
- Todo importe nuevo declara su origen (`supuesto` mientras no haya dato real) y su rubro está en la tabla de incertidumbre.
- Ningún texto de la interfaz queda sin tildes ni mezclado de idioma.

## Fuera de alcance (decisión pendiente del dueño, no autorizada todavía)

- **Clima en vivo y ubicación real**: requiere un servicio externo de clima (por ejemplo Open-Meteo), cambiar la política de
  seguridad del Worker (`connect-src`, `geolocation`), pedir permiso de ubicación al usuario y una ficha (`docs/fichas.md`).
  La escena ya queda preparada: recibe `{hora, clima}` y cualquier fuente futura solo tiene que llamarla.
- Tarifas reales: hoy son **supuestos de demostración** (origen `supuesto`, incertidumbre alta y visible). Se reemplazan al cargar
  precios reales (combustible, alojamiento, peajes) en la fase 1.
- Distancias: línea recta entre capitales × 1,3. Es una estimación y la pantalla lo dice. Rutas reales llegan con PMTiles (fase 2).
- Micro y avión: solo se muestran como «pronto».

## Datos geográficos

Coordenadas aproximadas (± 0,1°) de las capitales de cada provincia, región o departamento. **Sin verificar contra una fuente
oficial** (por eso las distancias son estimadas).
