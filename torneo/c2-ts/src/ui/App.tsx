import { computed, signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { aMoneda, MONEDAS, rango, type Moneda } from 'nucleo';
import type { Datos } from '../datos.ts';
import { urlBooking } from '../enlaces.ts';
import { dinero, TEXTO_ERROR } from '../formato.ts';

export function App({ datos }: { datos: Datos }) {
  const sel = useRef(signal(datos.escapadas[0]!.id)).current;
  const mon = useRef(signal<Moneda>('ARS')).current;
  const cuenta = useRef(computed(() => {
    const e = datos.escapadas.find((x) => x.id === sel.value)!;
    return { e, r: rango(e.filas) };
  })).current;
  const { e, r } = cuenta.value;
  const m = mon.value;
  const conv = (c: number) => aMoneda(c, 'ARS', m, datos.cotizaciones);
  const mostrar = (c: number) => { const x = conv(c); return 'ok' in x ? dinero(x.ok, m) : `— (${TEXTO_ERROR[x.error]})`; };

  const mapaEl = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ruta = datos.rutas.find((x) => x.id === e.ruta);
    let mapa: { remove(): void } | undefined;
    let vivo = true;
    if (ruta && mapaEl.current) {
      import('@compartido/mapa.ts').then((mod) => mod.montarMapa(mapaEl.current!, ruta.geom)).then((mp) => { if (vivo) mapa = mp; else mp.remove(); });
    }
    return () => { vivo = false; mapa?.remove(); };
  }, [e.ruta]);

  const supuestos = e.filas.filter((f) => f.origen === 'supuesto').length;
  const reservar = urlBooking(e.destino, e.fecha, e.noches, e.personas);
  const cot = m === 'ARS' ? null : datos.cotizaciones[m];

  return (
    <main class="app">
      <h1>RUTA · presupuesto de la escapada</h1>
      <div class="tabs" role="group" aria-label="Escapada">
        {datos.escapadas.map((x) => (
          <button key={x.id} aria-pressed={x.id === e.id} onClick={() => (sel.value = x.id)}>{x.nombre}</button>
        ))}
      </div>
      <section class="tarjeta">
        <div class="monedas" role="group" aria-label="Moneda">
          {MONEDAS.map((k) => <button key={k} aria-pressed={k === m} onClick={() => (mon.value = k)}>{k}</button>)}
        </div>
        {'error' in r ? (
          <p class="error" role="alert">No se puede calcular: {TEXTO_ERROR[r.error]}.</p>
        ) : (
          <>
            <p class="fecha">{e.destino} · {e.noches} noches · {e.personas} personas · desde {e.fecha}</p>
            <div class="total" data-testid="total">{mostrar(r.ok.prob)}</div>
            <div class="rango" data-testid="rango">Entre {mostrar(r.ok.min)} y {mostrar(r.ok.max)}</div>
            <p class="aviso">{supuestos} de {e.filas.length} filas son supuestos.</p>
            {cot && <p class="nota">Cotización {m}: {cot.valor} pesos, del {cot.fecha} ({cot.fuente}).</p>}
            <table>
              <thead><tr><th>Concepto</th><th class="num">Importe</th></tr></thead>
              <tbody>
                {e.filas.map((f) => (
                  <tr key={f.nombre}><td>{f.nombre}<div class="origen">{f.rubro} · {f.origen}</div></td><td class="num">{mostrar(f.centavos)}</td></tr>
                ))}
              </tbody>
            </table>
            <p class="nota">Cada fila se redondea sola; el total sale del total en pesos.</p>
          </>
        )}
      </section>
      <section>
        <div id="mapa" ref={mapaEl} role="img" aria-label={`Mapa de la ruta a ${e.destino}`} />
        <p class="nota mapa-nota">Ruta guardada: se ve sin conexión.</p>
      </section>
      <div class="pie">
        {reservar ? <a class="reservar" href={reservar} target="_blank" rel="noopener noreferrer">Reservar en Booking</a> : <p class="error">Enlace de reserva no válido.</p>}
      </div>
    </main>
  );
}
