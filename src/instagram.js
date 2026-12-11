// Lee la exportacion oficial de Instagram del dueño (saved_collections.json) y arma pistas para el catalogo. Sin red, sin DOM.
// Regla de la casa: tipo y region salen SOLO de reglas escritas aca; si ninguna aplica quedan vacios y la pantalla los pone en «Para revisar».
export const COLECCIONES_VIAJE = ['Escapadas', 'Para viajar', 'Excursiones', 'Restobar'];

/** El export llega con el UTF-8 leido como latin1 («DescripciÃ³n»): lo arregla; si no se puede, lo deja como estaba. @param {unknown} s */
export function arreglarTexto(s) {
  if (typeof s !== 'string') return '';
  if (/[^\u0000-\u00ff]/.test(s)) return s;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0))); } catch { return s; }
}

const plano = (s) => arreglarTexto(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const TIPO = [
  ['alojamiento', /(cabana|hotel|hosteria|hostel|posada|alojamiento|hospedaje|airbnb|apart|lodge|glamping|camping|resort|bungalow)/],
  ['experiencia', /(excursion|trekking|\btour|cabalgata|rafting|kayak|parapente|travesia|buceo|tirolesa|safari|senderismo|caminata)/],
  ['naturaleza', /(cascada|laguna|\blago\b|cerro|mirador|reserva natural|playa|volcan|glaciar|parque nacional|salinas|canon|quebrada|valle)/],
  ['gastronomia', /(restaurante|parrilla|\bmenu|bodega|gastronom|cocina|cafe|cerveceria|\bresto|pizza|almuerzo|brunch|degustacion)/],
  ['tip', /(\btips?\b|consejos|\bguia\b|itinerario|presupuesto|recomendaciones)/],
];
const TIPO_POR_COLECCION = { restobar: 'gastronomia', excursiones: 'experiencia' };
const REGION = [
  ['Cuyo', /(mendoza|san juan|san luis|potrerillos|uspallata|malargue|san rafael|\bcuyo\b|valle de uco|tupungato|cacheuta)/],
  ['Centro', /(cordoba|carlos paz|mina clavero|villa general belgrano|buenos aires|tandil|mar del plata|pinamar|carilo|santa fe|rosario|la plata|entre rios|villa gesell|miramar)/],
  ['Patagonia', /(patagonia|bariloche|angostura|san martin de los andes|neuquen|rio negro|chubut|el bolson|esquel|calafate|chalten|ushuaia|tierra del fuego|santa cruz|puerto madryn|trevelin|junin de los andes|villa traful|caviahue|copahue|las grutas|valdes)/],
  ['Noroeste', /(\bsalta\b|jujuy|tucuman|catamarca|la rioja|cafayate|tilcara|purmamarca|humahuaca|santiago del estero|tafi del valle|famatina)/],
  ['Noreste', /(misiones|iguazu|corrientes|\bchaco\b|formosa|esteros del ibera|posadas|concordia)/],
  ['Chile', /(\bchile\b|valparaiso|vina del mar|pucon|atacama|torres del paine|puerto varas|chiloe|villarrica|punta arenas|puerto natales)/],
  ['Uruguay', /(uruguay|punta del este|colonia del sacramento|montevideo|jose ignacio|cabo polonio)/],
  ['Brasil', /(brasil|florianopolis|rio de janeiro|camboriu|bombinhas|buzios|porto de galinhas|jericoacoara|gramado)/],
  ['Otro país', /(mexico|cancun|europa|espana|paris|italia|\bperu\b|cusco|machu|bolivia|uyuni|colombia|cartagena|punta cana|miami|nueva york|tailandia|japon|egipto|dubai)/],
];

/** @param {string} texto @param {string} coleccion */
export const deducirTipo = (texto, coleccion) => TIPO.find(([, r]) => r.test(plano(texto)))?.[0] ?? TIPO_POR_COLECCION[plano(coleccion).trim()] ?? '';
/** La region que se nombra primero en el texto, o '' si no hay ninguna conocida. @param {string} texto */
export function deducirRegion(texto) {
  const t = plano(texto);
  const hits = REGION.map(([region, r]) => [region, t.search(r)]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1]);
  return hits[0]?.[0] ?? '';
}
/** Primer importe CON moneda del texto (nunca un numero suelto, como un telefono), o ''. @param {string} texto */
export function deducirPrecio(texto) {
  const m = /(USD|U\$S|US\$|CLP|ARS|\$)\s*\d[\d.,]*/i.exec(texto);
  return m ? m[0].replace(/[.,]+$/, '').trim() : '';
}

const etiqueta = (lista, nombre) => (Array.isArray(lista) ? lista : []).find((x) => x && arreglarTexto(x.label) === nombre);
const valor = (lista, nombre) => arreglarTexto(etiqueta(lista, nombre)?.value).trim();

/** @param {any} item un reel guardado dentro de una coleccion */
function leerItem(item) {
  const campos = Array.isArray(item?.dict) ? item.dict : [];
  const url = valor(campos, 'URL');
  const prop = campos.find((x) => x?.title === 'Propietario')?.dict?.[0]?.dict;
  const usuario = valor(prop, 'Nombre de usuario'), nombre = valor(prop, 'Nombre'), perfil = valor(prop, 'URL');
  const descripcion = valor(campos, 'Descripción').replace(/\s+/g, ' ');
  return { url, usuario, nombre, perfil: /^https:\/\/(www\.)?instagram\.com\//.test(perfil) ? perfil : usuario ? `https://www.instagram.com/${usuario}/` : '', descripcion };
}

/** Pistas de las colecciones pedidas. Un reel en dos colecciones da una sola pista. entradas = registros + repetidas + descartadas.
 * @param {any[]} colecciones contenido de saved_collections.json @param {{ colecciones?: string[] }} [o] */
export function leerColecciones(colecciones, { colecciones: pedidas = COLECCIONES_VIAJE } = {}) {
  const quiero = new Map(pedidas.map((n) => [plano(n).trim(), n]));
  const vistas = new Set(), porUrl = new Map(), avisos = [];
  let entradas = 0, repetidas = 0, descartadas = 0;
  for (const c of Array.isArray(colecciones) ? colecciones : []) {
    const nombre = valor(c?.label_values, 'Nombre');
    const clave = plano(nombre).trim();
    if (!quiero.has(clave)) continue;
    vistas.add(clave);
    for (const item of (c.label_values ?? []).flatMap((l) => (Array.isArray(l?.dict) ? l.dict : []))) {
      entradas++;
      const x = leerItem(item);
      if (!x.url) { descartadas++; avisos.push(`un item de «${nombre.trim()}» no trae enlace`); continue; }
      const previo = porUrl.get(x.url);
      if (previo) { repetidas++; if (!previo.colecciones.includes(nombre.trim())) previo.colecciones.push(nombre.trim()); continue; }
      const nota = x.descripcion.length > 280 ? `${x.descripcion.slice(0, 280)}…` : x.descripcion;
      porUrl.set(x.url, {
        tipo: deducirTipo(x.descripcion, nombre), region: deducirRegion(x.descripcion), precio: deducirPrecio(x.descripcion),
        enlaces: [x.url, ...(x.perfil ? [x.perfil] : [])], cuenta: x.usuario ? `@${x.usuario}${x.nombre ? ` (${x.nombre})` : ''}` : x.nombre,
        nota, colecciones: [nombre.trim()],
      });
    }
  }
  return { entradas, registros: [...porUrl.values()], repetidas, descartadas, avisos, faltantes: [...quiero].filter(([k]) => !vistas.has(k)).map(([, n]) => n) };
}
