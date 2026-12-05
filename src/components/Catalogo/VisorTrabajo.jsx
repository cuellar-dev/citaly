import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Reply, X } from 'lucide-react'
import Foto from '../Foto/Foto.jsx'
import { servicioDe } from '../../utils/catalogo.js'

/* Una foto del catálogo a pantalla completa, con lo que hace falta para
   decidir: título, estilos, servicio y precio, y «Lo quiero así».

   - La foto ocupa toda la pantalla y se ve ENTERA (contain), sea vertical u
     horizontal: nunca se recorta.
   - La información va encima, abajo, sobre un velo; tocar la foto la
     esconde o la enseña para ver el trabajo limpio.
   - Pasar: flechas, ← →, o deslizar a los lados. Cerrar: ✕, Esc, o
     deslizar hacia abajo.
   Se monta en body, así que recibe las variables del ambiente. */

const UMBRAL = 60

function VisorTrabajo({ fotos, fotoId, servicios, estilo, onCambiar, onCerrar, onQuiero }) {
  const indice = fotos.findIndex((f) => f.id === fotoId)
  const foto = fotos[indice]
  const cerrarRef = useRef(null)
  const toque = useRef(null)
  const [limpio, setLimpio] = useState(false)
  const [arrastre, setArrastre] = useState({ x: 0, y: 0 })

  const ir = (paso) => {
    if (fotos.length < 2) return
    const siguiente = fotos[(indice + paso + fotos.length) % fotos.length]
    onCambiar(siguiente.id)
  }

  useEffect(() => {
    const previo = document.activeElement
    cerrarRef.current?.focus()
    const scroll = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = scroll
      previo?.focus?.()
    }
  }, [])

  useEffect(() => {
    const tecla = (e) => {
      if (e.key === 'Escape') onCerrar()
      if (e.key === 'ArrowRight') ir(1)
      if (e.key === 'ArrowLeft') ir(-1)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  /* Deslizar: se decide el eje con el primer movimiento claro, y la foto
     sigue al dedo mientras tanto. */
  const empezar = (e) => {
    if (e.touches.length !== 1) return
    toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, eje: null }
  }
  const mover = (e) => {
    const t = toque.current
    if (!t) return
    const dx = e.touches[0].clientX - t.x
    const dy = e.touches[0].clientY - t.y
    if (!t.eje && Math.hypot(dx, dy) > 10) t.eje = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
    if (t.eje === 'x') setArrastre({ x: dx, y: 0 })
    if (t.eje === 'y' && dy > 0) setArrastre({ x: 0, y: dy })
  }
  const soltar = () => {
    const t = toque.current
    toque.current = null
    const { x, y } = arrastre
    setArrastre({ x: 0, y: 0 })
    if (!t?.eje) return
    if (t.eje === 'x' && Math.abs(x) > UMBRAL) ir(x < 0 ? 1 : -1)
    if (t.eje === 'y' && y > UMBRAL * 1.5) onCerrar()
  }

  if (!foto) return null
  const servicio = servicioDe(servicios, foto.servicioId)
  const moviendo = arrastre.x !== 0 || arrastre.y !== 0

  return createPortal(
    <div
      className={`cat-visor${limpio ? ' cat-visor--limpio' : ''}`}
      style={{ ...estilo, '--visor-fundido': Math.max(0, 1 - arrastre.y / 400) }}
      role="dialog"
      aria-modal="true"
      aria-label={foto.titulo || 'Trabajo'}
    >
      <div
        className={`cat-visor-escena${moviendo ? ' cat-visor-escena--arrastre' : ''}`}
        style={moviendo ? { transform: `translate(${arrastre.x}px, ${arrastre.y}px)` } : undefined}
        onClick={() => setLimpio((v) => !v)}
        onTouchStart={empezar}
        onTouchMove={mover}
        onTouchEnd={soltar}
        onTouchCancel={soltar}
      >
        <div className="cat-visor-foto foto-marco tema-oscuro-fijo">
          <Foto
            key={foto.id}
            src={foto.url}
            alt={foto.titulo || 'Trabajo del local'}
            anchos={[640, 1000, 1400, 2000]}
            sizes="100vw"
            carga="eager"
          />
        </div>
      </div>

      <div className="cat-visor-arriba">
        <span className="cat-visor-cuenta">
          {indice + 1} / {fotos.length}
        </span>
        <button ref={cerrarRef} type="button" className="cat-visor-cerrar" onClick={onCerrar} aria-label="Cerrar">
          <X size={22} />
        </button>
      </div>

      {fotos.length > 1 ? (
        <>
          <button type="button" className="cat-visor-flecha cat-visor-flecha--izq" onClick={() => ir(-1)} aria-label="Foto anterior">
            <ChevronLeft size={24} />
          </button>
          <button type="button" className="cat-visor-flecha cat-visor-flecha--der" onClick={() => ir(1)} aria-label="Foto siguiente">
            <ChevronRight size={24} />
          </button>
        </>
      ) : null}

      <div className="cat-visor-info">
        <div className="cat-visor-textos">
          <h2>{foto.titulo || 'Trabajo'}</h2>
          {foto.etiquetas.length ? (
            <ul className="cat-visor-etiquetas" aria-label="Estilos">
              {foto.etiquetas.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : null}
          {servicio ? (
            <p className="cat-visor-servicio">
              {servicio.nombre} · {servicio.precio ? `desde ${servicio.precio} CUP` : 'gratis'}
            </p>
          ) : null}
        </div>
        {onQuiero ? (
          <button type="button" className="cat-boton cat-boton--grande" onClick={() => onQuiero(foto)}>
            <Reply size={18} strokeWidth={2.4} aria-hidden="true" />
            Lo quiero así
          </button>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}

export default VisorTrabajo
