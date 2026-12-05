import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Images, Reply, X } from 'lucide-react'
import Foto from '../Foto/Foto.jsx'
import './citaReferencia.css'

/* La foto de referencia de una cita, citada como un mensaje respondido en
   WhatsApp: barra de color, miniatura, «Tu referencia» y el título.
   Sale en la reserva (con ✕ para quitarla), en Mis citas y en el panel del
   dueño (compacta, sin ✕). `foto` es { url, titulo } (o { url, texto } si
   viene guardada en la cita). */

export function CitaReferencia({ foto, etiqueta = 'Tu referencia', compacta = false, onQuitar, onCambiar }) {
  const titulo = foto.titulo || foto.texto || 'Foto del catálogo'
  return (
    <div className={`cita-ref${compacta ? ' cita-ref--compacta' : ''}`}>
      <span className="cita-ref-barra" aria-hidden="true" />
      <div className="cita-ref-textos">
        <span className="cita-ref-etiqueta">
          <Reply size={13} strokeWidth={2.6} aria-hidden="true" />
          {etiqueta}
        </span>
        <span className="cita-ref-titulo">{titulo}</span>
        {onCambiar ? (
          <button type="button" className="cita-ref-cambiar" onClick={onCambiar}>
            Cambiar foto
          </button>
        ) : null}
      </div>
      <span className="cita-ref-foto foto-marco">
        <Foto src={foto.url} alt="" ancho={compacta ? 96 : 160} proporcion={1} />
      </span>
      {onQuitar ? (
        <button type="button" className="cita-ref-quitar" onClick={onQuitar} aria-label="Quitar la referencia">
          <X size={16} />
        </button>
      ) : null}
    </div>
  )
}

/** «¿Tienes una referencia? Elígela del catálogo» */
export function BotonElegirReferencia({ onClick }) {
  return (
    <button type="button" className="cita-ref-elegir" onClick={onClick}>
      <Images size={18} strokeWidth={2.2} aria-hidden="true" />
      <span>
        <strong>¿Tienes una referencia?</strong>
        <small>Elígela del catálogo del local y el profesional sabrá lo que quieres.</small>
      </span>
    </button>
  )
}

/** Hoja con las fotos del catálogo para elegir una. */
export function SelectorReferencia({ fotos, elegida, onElegir, onCerrar }) {
  const cerrarRef = useRef(null)
  const onCerrarRef = useRef(onCerrar)
  useEffect(() => {
    onCerrarRef.current = onCerrar
  })

  /* Al abrir: foco en cerrar, Esc cierra, y al salir el foco vuelve. */
  useEffect(() => {
    const previo = document.activeElement
    cerrarRef.current?.focus()
    const tecla = (e) => e.key === 'Escape' && onCerrarRef.current()
    window.addEventListener('keydown', tecla)
    return () => {
      window.removeEventListener('keydown', tecla)
      previo?.focus?.()
    }
  }, [])

  return createPortal(
    <div className="cita-ref-hoja-zona" role="dialog" aria-modal="true" aria-labelledby="cita-ref-hoja-titulo">
      <button type="button" className="cita-ref-hoja-velo" onClick={onCerrar} aria-label="Cerrar" tabIndex={-1} />
      <div className="cita-ref-hoja">
        <header className="cita-ref-hoja-cabecera">
          <h2 id="cita-ref-hoja-titulo">Elige tu referencia</h2>
          <button ref={cerrarRef} type="button" className="cita-ref-hoja-cerrar" onClick={onCerrar} aria-label="Cerrar">
            <X size={20} />
          </button>
        </header>
        <ul className="cita-ref-hoja-fotos">
          {fotos.map((foto) => (
            <li key={foto.id}>
              <button
                type="button"
                className={`cita-ref-hoja-foto foto-marco${elegida === foto.id ? ' cita-ref-hoja-foto--elegida' : ''}`}
                onClick={() => onElegir(foto)}
                aria-pressed={elegida === foto.id}
                aria-label={foto.titulo || 'Trabajo'}
              >
                <Foto src={foto.url} alt="" anchos={[160, 320]} sizes="33vw" proporcion={1} />
                {foto.titulo ? <span>{foto.titulo}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  )
}
