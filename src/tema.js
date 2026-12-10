// Tema claro/oscuro: sigue al sistema, se puede cambiar y se recuerda en el equipo (localStorage; si no se puede guardar, sigue andando).
const CLAVE = 'ruta-tema';

/** @returns {'claro' | 'oscuro'} */
export function temaInicial() {
  let guardado = null;
  try { guardado = localStorage.getItem(CLAVE); } catch (e) { console.warn('No se puede recordar el tema en este equipo', e); }
  if (guardado === 'claro' || guardado === 'oscuro') return guardado;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
}

/** @param {'claro' | 'oscuro'} t */
export function aplicarTema(t, recordar = false) {
  document.documentElement.dataset.tema = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'oscuro' ? '#0b1020' : '#f4f0ff');
  if (!recordar) return;
  try { localStorage.setItem(CLAVE, t); } catch (e) { console.warn('No se pudo guardar el tema', e); }
}
