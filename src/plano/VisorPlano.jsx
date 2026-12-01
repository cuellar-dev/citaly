import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react'
import Plano from './Plano.jsx'
import { pisosReales, resumenEspacio } from './modelo.js'
import './visorPlano.css'

/* El plano tal como lo ve quien reserva (y el dueño en Mi Negocio).

   - Ocupa todo el ancho y la altura que pide su forma (hasta ~60 % de la
     pantalla), en vez de una caja fija de 200 px.
   - Con más de un piso o parte aparte (zona de atrás, patio…), se ve como
     una galería: se desliza con el dedo o con las flechas, cada parte va
     centrada y con su nombre y lo que cabe en ella. Arriba, unas pestañas
     pequeñas para saltar directo ("Planta baja · Patio · 3 libres").
   - "Ver en grande" abre el plano a pantalla completa con pellizco para
     acercar: para locales grandes en un móvil. Se descarga al abrirlo. */

const VistaGrande = lazy(() => import('./VistaGrande.jsx'))

export function PestanasPisos({ plano, piso, onPiso, estados }) {
  if (plano.pisos.length < 2) return null
  return (
    <div className="visor-pisos" role="tablist" aria-label="Partes del local">
      {plano.pisos.map((p) => {
        const { libres } = resumenEspacio(plano, p.id, estados)
        return (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={piso === p.id}
            className={`visor-piso${piso === p.id ? ' visor-piso--activo' : ''}${p.parte ? ' visor-piso--parte' : ''}`}
            onClick={() => onPiso(p.id)}
          >
            {p.nombre}
            {libres != null && (
              <span className="visor-piso-libres">
                {libres === 0 ? 'nada libre' : `${libres} ${libres === 1 ? 'libre' : 'libres'}`}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/**
 * Galería de pisos y partes. `render(pisoId)` dibuja cada uno (así la usan
 * el visor del cliente y la sala del dueño). Controlada: piso + onPiso.
 */
export function GaleriaEspacios({ plano, piso, onPiso, estados, render, conResumen = true }) {
  const pistaRef = useRef(null)
  const ids = plano.pisos.map((p) => p.id)
  const indice = Math.max(0, ids.indexOf(piso))
  const varios = ids.length > 1
  const tocandoRef = useRef(false)

  /* Si cambia el piso desde fuera (pestaña, escalera…), se desliza hasta él. */
  useEffect(() => {
    const pista = pistaRef.current
    if (!pista || !varios) return
    const destino = indice * pista.clientWidth
    if (Math.abs(pista.scrollLeft - destino) > 4 && !tocandoRef.current) {
      const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      pista.scrollTo({ left: destino, behavior: reducido ? 'auto' : 'smooth' })
    }
  }, [indice, varios])

  const alDeslizar = () => {
    const pista = pistaRef.current
    if (!pista) return
    const i = Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth))
    if (ids[i] && ids[i] !== piso) {
      tocandoRef.current = true
      onPiso(ids[i])
      requestAnimationFrame(() => {
        tocandoRef.current = false
      })
    }
  }

  if (!varios) return <div className="visor-plano-lienzo">{render(ids[0])}</div>

  return (
    <div className="visor-galeria">
      <div ref={pistaRef} className="visor-galeria-pista" onScroll={alDeslizar}>
        {plano.pisos.map((p) => {
          const r = resumenEspacio(plano, p.id, estados)
          return (
            <section
              key={p.id}
              className="visor-galeria-hoja"
              aria-label={p.nombre}
              aria-hidden={p.id !== piso || undefined}
              inert={p.id !== piso ? '' : undefined}
            >
              {conResumen && (
                <header className="visor-galeria-cabeza">
                  <strong>{p.nombre}</strong>
                  <span>
                    {r.mesas} {r.mesas === 1 ? 'mesa' : 'mesas'} · {r.asientos} personas
                    {r.libres != null && ` · ${r.libres === 0 ? 'nada libre' : `${r.libres} ${r.libres === 1 ? 'libre' : 'libres'}`}`}
                  </span>
                </header>
              )}
              <div className="visor-plano-lienzo">{render(p.id)}</div>
            </section>
          )
        })}
      </div>
      <button
        type="button"
        className="visor-galeria-flecha visor-galeria-flecha--antes"
        disabled={indice === 0}
        onClick={() => onPiso(ids[indice - 1])}
        aria-label="Parte anterior"
      >
        <ChevronLeft size={18} strokeWidth={2.4} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="visor-galeria-flecha visor-galeria-flecha--despues"
        disabled={indice === ids.length - 1}
        onClick={() => onPiso(ids[indice + 1])}
        aria-label="Parte siguiente"
      >
        <ChevronRight size={18} strokeWidth={2.4} aria-hidden="true" />
      </button>
      <div className="visor-galeria-puntos" aria-hidden="true">
        {ids.map((id) => (
          <span key={id} className={id === piso ? 'visor-galeria-punto visor-galeria-punto--activo' : 'visor-galeria-punto'} />
        ))}
      </div>
    </div>
  )
}

function VisorPlano({ plano, estados, elegidas = [], unir = false, onMesa, tocarTodas = false, titulo = 'Plano del local', apagado = false, conGrande = true, piso: pisoFuera, onPiso: onPisoFuera, children }) {
  const pisoDeElegida = plano.piezas.find((p) => p.id === elegidas[0])?.piso
  const [pisoPropio, setPisoPropio] = useState(pisoDeElegida ?? plano.pisos[0].id)
  const [grande, setGrande] = useState(false)
  const piso = plano.pisos.some((p) => p.id === (pisoFuera ?? pisoPropio)) ? (pisoFuera ?? pisoPropio) : plano.pisos[0].id
  const setPiso = onPisoFuera ?? setPisoPropio

  /* La escalera lleva al piso siguiente (o vuelve al primero); las partes aparte no tienen escalera. */
  const reales = pisosReales(plano)
  const subir = () => {
    const i = reales.findIndex((p) => p.id === piso)
    setPiso(reales[(i + 1) % reales.length].id)
  }
  const nombre = (id) => plano.pisos.find((p) => p.id === id)?.nombre

  return (
    <div className={`visor-plano${apagado ? ' visor-plano--apagado' : ''}`}>
      <PestanasPisos plano={plano} piso={piso} onPiso={setPiso} estados={estados} />
      <div className="visor-plano-marco">
        <GaleriaEspacios
          plano={plano}
          piso={piso}
          onPiso={setPiso}
          estados={estados}
          render={(id) => (
            <Plano
              plano={plano}
              piso={id}
              estados={estados}
              elegidas={elegidas}
              unir={unir}
              onMesa={apagado ? undefined : onMesa}
              tocarTodas={tocarTodas}
              onEscalera={reales.length > 1 ? subir : undefined}
              titulo={plano.pisos.length > 1 ? `${titulo}, ${nombre(id)}` : titulo}
            />
          )}
        />
        {conGrande && (
          <button type="button" className="visor-plano-grande" onClick={() => setGrande(true)} aria-label="Ver el plano en grande">
            <Maximize2 size={16} strokeWidth={2.3} aria-hidden="true" />
          </button>
        )}
      </div>
      {children}
      {grande && (
        <Suspense fallback={null}>
          <VistaGrande
            plano={plano}
            pisoInicial={piso}
            estados={estados}
            elegidas={elegidas}
            unir={unir}
            tocarTodas={tocarTodas}
            onMesa={
              apagado || !onMesa
                ? undefined
                : (id) => {
                    onMesa(id)
                    setGrande(false)
                  }
            }
            titulo={titulo}
            onCerrar={() => setGrande(false)}
          />
        </Suspense>
      )}
    </div>
  )
}

export default VisorPlano

/** Leyenda de colores bajo el plano. */
export function LeyendaPlano({ items, sillas = true }) {
  return (
    <ul className="visor-leyenda" aria-label="Qué significa cada color">
      {items.map((it) => (
        <li key={it.id}>
          <span className={`visor-leyenda-muestra visor-leyenda-muestra--${it.id}`} aria-hidden="true" />
          {it.texto}
        </li>
      ))}
      {sillas && (
        <li className="visor-leyenda-sillas">
          <span className="visor-leyenda-silla" aria-hidden="true" />
          Cada silla, una persona
        </li>
      )}
    </ul>
  )
}
