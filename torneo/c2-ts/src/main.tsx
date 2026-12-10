import { render } from 'preact';
import { iniciar } from 'nucleo';
import '@compartido/estilos.css';
import { cargarDatos } from './datos.ts';
import { App } from './ui/App.tsx';

const raiz = document.getElementById('raiz')!;
Promise.all([iniciar(), cargarDatos()])
  .then(([, datos]) => render(<App datos={datos} />, raiz))
  .catch((err: Error) => { raiz.textContent = `No se pudo iniciar: ${err.message}`; raiz.className = 'error'; });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* sin SW sigue andando */ });
