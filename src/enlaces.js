// Enlaces externos: el UNICO camino es safeUrl (https y host de la lista, o subdominio; con hosts = null, cualquier host https).
const HOSTS_OK = ['booking.com', 'airbnb.com.ar', 'wa.me', 'mail.google.com', 'instagram.com'];

/** @param {string} u @param {string[] | null} [hosts] null = cualquier host (solo para enlaces que carga el dueño). @returns {string | null} */
export function safeUrl(u, hosts = HOSTS_OK) {
  let url;
  try { url = new URL(u); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  if (hosts === null) return url.hostname.includes('.') ? url.toString() : null;
  return hosts.some((h) => url.hostname === h || url.hostname.endsWith('.' + h)) ? url.toString() : null;
}

/** AAAA-MM-DD + n dias, en UTC (sin depender de la zona horaria). @param {string} fecha @param {number} dias */
export function sumarDias(fecha, dias) {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

/** @param {string} destino @param {string} fecha @param {number} noches @param {number} personas @returns {string | null} */
export function urlBooking(destino, fecha, noches, personas) {
  const q = new URLSearchParams({
    ss: destino, checkin: fecha, checkout: sumarDias(fecha, noches),
    group_adults: String(personas), no_rooms: String(Math.max(1, Math.ceil(personas / 2))), group_children: '0',
  });
  return safeUrl(`https://www.booking.com/searchresults.es.html?${q}`);
}
