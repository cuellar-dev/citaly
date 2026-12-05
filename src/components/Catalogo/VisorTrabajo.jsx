import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Reply, X } from 'lucide-react'
import Foto from '../Foto/Foto.jsx'
import { servicioDe } from '../../utils/catalogo.js'

/* Una foto del catálogo en grande, con lo que hace falta para decidir:
   título, estilos, servicio y precio, y «Lo quiero así».
   Flechas (y ← →) para pasar; Esc o la ✕ para cerrar. Se monta en body,
   así que recibe las variables del ambiente para seguir con su color. */

function VisorTrabajo({ fotos, fotoId, servicios, estilo, onCambiar, onCerrar, onQuiero }) {
  const indice = fotos.findIndex((f) => f.id === fotoId)
  const foto = fotos[indice]
  const cerrarRef = useRef(null)

  const ir = (paso) => {
    if (!fotos.length) return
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

  if (!foto) return null
  const servicio = servicioDe(servicios, foto.servicioId)

  return createPortal(
    <div className="cat-visor" style={estilo} role="dialog" aria-modal="true" aria-label={foto.titulo || 'Trabajo'}>
      <button type="button" className="cat-visor-fondo" onClick={onCerrar} aria-label="Cerrar" tabIndex={-1} />
      <div className="cat-visor-caja">
        <div className="cat-visor-foto foto-marco">
          <Foto
            key={foto.id}
            src={foto.url}
            alt={foto.titulo || 'Trabajo del local'}
            anchos={[640, 1000, 1400]}
            sizes="(min-width: 900px) 720px, 100vw"
            carga="eager"
          />
          {fotos.length > 1 ? (
            <>
              <button type="button" className="cat-visor-flecha cat-visor-flecha--izq" onClick={() => ir(-1)} aria-label="Foto anterior">
                <ChevronLeft size={22} />
              </button>
              <button type="button" className="cat-visor-flecha cat-visor-flecha--der" onClick={() => ir(1)} aria-label="Foto siguiente">
                <ChevronRight size={22} />
              </button>
            </>
          ) : null}
          <span className="cat-visor-cuenta">
            {indice + 1} / {fotos.length}
          </span>
        </div>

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

        <button ref={cerrarRef} type="button" className="cat-visor-cerrar" onClick={onCerrar} aria-label="Cerrar">
          <X size={20} />
        </button>
      </div>
    </div>,
    document.body,
  )
}

export default VisorTrabajo
