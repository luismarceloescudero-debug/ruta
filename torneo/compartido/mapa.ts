// Mapa: MapLibre cargado en diferido. Estilo SIN fuentes de teselas: solo fondo + la ruta guardada,
// asi anda sin red (fase 0). El mapa base en PMTiles entra en la fase 2.
export type Geom = [number, number][]; // [lat, lon]

export async function montarMapa(el: HTMLElement, geom: Geom): Promise<{ remove(): void }> {
  const [{ Map: MapaGL }] = await Promise.all([import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl.css')]);
  const coords = geom.map(([la, lo]) => [lo, la] as [number, number]);
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  const mapa = new MapaGL({
    container: el,
    attributionControl: false,
    style: {
      version: 8,
      sources: {
        ruta: { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } } },
        puntas: { type: 'geojson', data: { type: 'FeatureCollection', features: [coords[0], coords[coords.length - 1]].map((c) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: c! } })) } },
      },
      layers: [
        { id: 'fondo', type: 'background', paint: { 'background-color': dark ? '#1d2b24' : '#e8efe6' } },
        { id: 'ruta-borde', type: 'line', source: 'ruta', paint: { 'line-color': dark ? '#0d1a14' : '#ffffff', 'line-width': 8 } },
        { id: 'ruta', type: 'line', source: 'ruta', paint: { 'line-color': dark ? '#6fcaa4' : '#1f5f4a', 'line-width': 4 } },
        { id: 'puntas', type: 'circle', source: 'puntas', paint: { 'circle-radius': 7, 'circle-color': '#d9822b', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } },
      ],
    },
  });
  const lons = coords.map((c) => c[0]), lats = coords.map((c) => c[1]);
  mapa.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: 32, animate: false });
  return mapa;
}
