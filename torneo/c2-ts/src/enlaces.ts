const HOSTS_OK = ['booking.com', 'airbnb.com.ar', 'wa.me', 'mail.google.com', 'instagram.com'];

/** Unico camino para poner un enlace externo en pantalla: https y host de la lista (o subdominio). */
export function safeUrl(u: string, hosts: string[] = HOSTS_OK): string | null {
  let url: URL;
  try { url = new URL(u); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  return hosts.some((h) => url.hostname === h || url.hostname.endsWith('.' + h)) ? url.toString() : null;
}

/** AAAA-MM-DD + n dias, en UTC (sin depender de la zona horaria de la maquina). */
export function sumarDias(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

export function urlBooking(destino: string, fecha: string, noches: number, personas: number): string | null {
  const q = new URLSearchParams({
    ss: destino,
    checkin: fecha,
    checkout: sumarDias(fecha, noches),
    group_adults: String(personas),
    no_rooms: String(Math.max(1, Math.ceil(personas / 2))),
    group_children: '0',
  });
  return safeUrl(`https://www.booking.com/searchresults.es.html?${q}`);
}
