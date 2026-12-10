// Portada animada: valle entre montañas con una ruta que se pierde en el horizonte, un auto que la recorre y un cielo que sigue a la hora y al clima.
// Todo el movimiento es CSS (portada.css) o SMIL; aca solo se eligen los atributos data-fase y data-clima y se ubica el astro.
import { h } from './ui.js';
import { CLIMAS, faseDelDia, posicionAstro, horaActual } from './clima.js';

// Camino en perspectiva: arranca ancho abajo y se angosta hasta el horizonte, entre dos montañas.
const PUNTOS = Array.from({ length: 61 }, (_, i) => {
  const u = 1 - i / 60;
  return { x: 500 + 105 * u ** 0.9 * Math.sin(5.2 * u ** 0.75), y: 272 + 168 * u ** 1.6, w: 3 + 32 * u ** 1.2 };
});
const f1 = (n) => Math.round(n * 10) / 10;
const CENTRO = 'M' + PUNTOS.map((p) => `${f1(p.x)} ${f1(p.y)}`).join(' L');
const lados = (signo) => PUNTOS.map((p, i) => {
  const a = PUNTOS[Math.max(0, i - 1)], c = PUNTOS[Math.min(PUNTOS.length - 1, i + 1)];
  const dx = c.x - a.x, dy = c.y - a.y, l = Math.hypot(dx, dy) || 1;
  return { x: p.x + (signo * p.w * -dy) / l, y: p.y + (signo * p.w * dx) / l };
});
const CINTA = 'M' + [...lados(1), ...lados(-1).reverse()].map((p) => `${f1(p.x)} ${f1(p.y)}`).join(' L') + 'Z';
const COCHE = `<g transform="scale(2)">
      <rect class="carroceria" x="-9" y="-4" width="18" height="8" rx="3"/><rect class="vidrio" x="-3" y="-3" width="7" height="6" rx="1.5"/>
      <circle class="faro" cx="9" cy="-2.2" r="1.6"/><circle class="faro" cx="9" cy="2.2" r="1.6"/>`;
const ESCENA = `
<svg xmlns="http://www.w3.org/2000/svg" class="escena" viewBox="0 40 1000 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <defs>
    <path id="nube" d="M25 40a15 15 0 0 1 5-29a20 20 0 0 1 38-2a17 17 0 0 1 27 14a13 13 0 0 1-3 17z"/>
    <radialGradient id="brillo-sol"><stop offset="0" stop-color="#fff6c2"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="astro" id="astro">
    <circle class="halo" r="70" fill="url(#brillo-sol)"/>
    <circle class="cuerpo" r="26"/>
    <circle class="crater c1" cx="-8" cy="-6" r="5"/><circle class="crater c2" cx="9" cy="8" r="4"/>
  </g>
  <g class="nubes">
    <g class="nube n1"><use href="#nube" x="60" y="40" transform="scale(1.6)"/></g><g class="nube n2"><use href="#nube" x="300" y="22" transform="scale(1.1)"/></g>
    <g class="nube n3"><use href="#nube" x="120" y="90" transform="scale(2)"/></g><g class="nube n4"><use href="#nube" x="480" y="60" transform="scale(1.3)"/></g>
    <g class="nube n5"><use href="#nube" x="40" y="130" transform="scale(1.5)"/></g><g class="nube n6"><use href="#nube" x="380" y="110" transform="scale(1.8)"/></g>
  </g>
  <path class="montana m1" d="M-20 440V250L100 190L170 225L260 150L350 215L430 185L500 240L570 185L650 215L740 150L830 225L900 190L1020 250V440z"/>
  <path class="nieve" d="M260 150l-30 26l18-6l12 12l12-10l16 8zM740 150l-30 26l18-6l12 12l12-10l16 8z"/>
  <path class="montana m2" d="M-20 440V300L80 240L200 270L300 205L400 262L450 275L500 272L550 275L600 262L700 205L800 270L920 240L1020 300V440z"/>
  <path class="valle" d="M-20 440V300L470 272H530L1020 300V440z"/>
  <path class="montana m3" d="M-80 440V190L60 140L190 70L290 150L380 215L472 272L181 440z"/>
  <path class="montana m3" d="M1080 440V190L940 140L810 70L710 150L620 215L528 272L819 440z"/>
  <path class="nieve" d="M190 70l-34 30l20-7l14 14l14-12l18 9zM810 70l-34 30l20-7l14 14l14-12l18 9z"/>
  <g class="pinos"><path d="M250 430l20-56l20 56zM290 430l14-40l14 40zM710 430l20-56l20 56zM750 430l14-40l14 40z"/></g>
  <path class="camino" d="${CINTA}"/>
  <path id="camino" class="linea" d="${CENTRO}"/>
  <g class="auto">
    ${COCHE}
      <path class="haz" d="M10 -3L24 -8V8L10 3z"/>
      <animateTransform attributeName="transform" type="scale" values="2.4;0.4" dur="16s" repeatCount="indefinite"/>
    </g>
    <animateMotion dur="16s" repeatCount="indefinite" rotate="auto" keyPoints="0;1" keyTimes="0;1" calcMode="linear"><mpath href="#camino"/></animateMotion>
  </g>
  <g class="auto otro">
    ${COCHE}
      <animateTransform attributeName="transform" type="scale" values="0.4;2.4" dur="22s" begin="-9s" repeatCount="indefinite"/>
    </g>
    <animateMotion dur="22s" begin="-9s" repeatCount="indefinite" rotate="auto" keyPoints="1;0" keyTimes="0;1" calcMode="linear"><mpath href="#camino"/></animateMotion>
  </g>
</svg>`;

/** @param {{ alIrAlFormulario?: () => void }} [opciones] */
export function crearPortada(opciones = {}) {
  const estado = { hora: horaActual(), clima: 'despejado', auto: true };
  const raiz = h('section', { class: 'portada', 'aria-label': 'Portada' });
  const cielos = h('div', { class: 'cielos', 'aria-hidden': 'true' }, ['amanecer', 'dia', 'atardecer', 'noche'].map((f) => h('div', { class: `cielo ${f}` })));
  const estrellas = h('div', { class: 'estrellas', 'aria-hidden': 'true' }, Array.from({ length: 70 }, (_, i) => {
    const e = h('span', { class: 'estrella' });
    e.style.setProperty('--x', `${(i * 37 + (i % 7) * 11) % 100}%`);
    e.style.setProperty('--y', `${(i * 53 + (i % 5) * 9) % 62}%`);
    e.style.setProperty('--t', `${2 + (i % 5) * 0.7}s`);
    e.style.setProperty('--d', `${(i % 9) * 0.35}s`);
    return e;
  }));
  const lluvia = h('div', { class: 'lluvia', 'aria-hidden': 'true' }, Array.from({ length: 90 }, (_, i) => {
    const g = h('span', { class: 'gota' });
    g.style.setProperty('--x', `${(i * 29 + (i % 11) * 7) % 100}%`);
    g.style.setProperty('--v', `${0.55 + (i % 6) * 0.08}s`);
    g.style.setProperty('--d', `${(i % 13) * 0.11}s`);
    return g;
  }));
  const destello = h('div', { class: 'destello', 'aria-hidden': 'true' });
  const escena = h('div', { class: 'capa-escena' });
  escena.append(document.importNode(new DOMParser().parseFromString(ESCENA, 'image/svg+xml').documentElement, true)); // texto fijo escrito arriba
  const texto = h('div', { class: 'portada-texto' },
    h('p', { class: 'sobre' }, 'Escapadas por ruta'),
    h('h1', null, 'RUTA'),
    h('p', { class: 'bajada' }, 'Contanos de dónde salís y adónde querés ir: te armamos 3 presupuestos, del Económico al Confort, con rango y sin sorpresas.'),
    h('a', { class: 'cta', href: '#formulario', onClick: (ev) => { ev.preventDefault(); opciones.alIrAlFormulario?.(); } }, 'Armar mi viaje'));

  const horaTexto = h('output', { class: 'hora-texto', for: 'prueba-hora' });
  const slider = h('input', { id: 'prueba-hora', type: 'range', min: '0', max: '23.5', step: '0.5', 'aria-label': 'Hora del día para previsualizar el cielo' });
  const chips = CLIMAS.map((c) => h('button', { type: 'button', 'data-clima': c.id, onClick: () => { estado.clima = c.id; pintar(); } }, `${c.icono} ${c.nombre}`));
  const ahora = h('button', { type: 'button', class: 'ahora', onClick: () => { estado.auto = true; estado.hora = horaActual(); pintar(); } }, 'Hora real');
  slider.addEventListener('input', () => { estado.auto = false; estado.hora = Number(slider.value); pintar(); });
  const prueba = h('details', { class: 'prueba' }, h('summary', null, 'Probar el cielo'),
    h('div', { class: 'prueba-cuerpo' }, h('div', { class: 'chips', role: 'group', 'aria-label': 'Clima' }, chips), h('div', { class: 'hora-fila' }, slider, horaTexto, ahora),
      h('p', { class: 'nota' }, 'El clima en vivo y tu ubicación todavía no están conectados: acá lo elegís a mano.')));
  raiz.append(cielos, estrellas, escena, lluvia, destello, texto, prueba);

  function pintar() {
    const fase = faseDelDia(estado.hora);
    raiz.dataset.fase = fase;
    raiz.dataset.clima = estado.clima;
    const p = posicionAstro(estado.hora);
    const astro = raiz.querySelector('#astro');
    astro?.setAttribute('class', `astro ${p.astro}`);
    astro?.style.setProperty('--ax', `${p.x}px`);
    astro?.style.setProperty('--ay', `${p.y}px`);
    slider.value = String(Math.floor(estado.hora * 2) / 2);
    const hh = Math.floor(estado.hora), mm = Math.round((estado.hora - hh) * 60);
    horaTexto.textContent = `${String(hh).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')} · ${fase}`;
    for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.clima === estado.clima));
  }
  pintar();
  setInterval(() => { if (estado.auto) { estado.hora = horaActual(); pintar(); } }, 60_000);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) raiz.querySelector('svg')?.pauseAnimations();
  return raiz;
}
