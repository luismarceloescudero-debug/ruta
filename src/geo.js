// Geografia minima: lista plana de lugares y distancia en linea recta. Las distancias son ESTIMADAS (capital a capital).

/** @typedef {{ id: string, nombre: string, lat: number, lon: number, pais: string, paisNombre: string, region: string, regionNombre: string }} Lugar */

/** @typedef {{ id: string, nombre: string, lat: number, lon: number }} LugarCrudo */
/** @typedef {{ paises: { id: string, nombre: string, regiones: { id: string, nombre: string, lugares: LugarCrudo[] }[] }[] }} DatosLugares */

/** Aplana {paises:[{regiones:[{lugares}]}]} a una lista de lugares con su pais y region. @param {DatosLugares} datos @returns {Lugar[]} */
export function aplanar(datos) {
  return datos.paises.flatMap((p) => p.regiones.flatMap((r) => r.lugares.map((l) => ({
    ...l, pais: p.id, paisNombre: p.nombre, region: r.id, regionNombre: r.nombre,
  }))));
}

/** Distancia en linea recta (haversine) en km, sin redondear. @param {{lat:number,lon:number}} a @param {{lat:number,lon:number}} b */
export function distanciaKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Puntos intermedios sobre la linea recta (para dibujar la ruta aproximada y las paradas). @param {{lat:number,lon:number}} a @param {{lat:number,lon:number}} b @param {number} n */
export function interpolar(a, b, n) {
  return Array.from({ length: n + 1 }, (_, i) => [a.lat + ((b.lat - a.lat) * i) / n, a.lon + ((b.lon - a.lon) * i) / n]);
}
