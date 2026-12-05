import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Foto from '../Foto/Foto.jsx'
import './tiraTrabajos.css'

/* La entrada al catálogo desde la ficha del local: la primera foto grande,
   cuatro pequeñas y, en la última, «+N». Tocar una abre esa foto dentro del
   catálogo; el botón lleva al catálogo entero. Va con los colores de la
   app, no los del catálogo: aquí aún estamos en la ficha. */

const VISIBLES = 5

function TiraTrabajos({ localId, fotos }) {
  const lista = fotos.filter((f) => f.rol !== 'antes')
  if (!lista.length) return null
  const vistas = lista.slice(0, VISIBLES)
  const resto = lista.length - vistas.length
  const base = `/local/${localId}/catalogo`

  return (
    <div className="tira-trabajos">
      <ul className="tira-trabajos-rejilla">
        {vistas.map((foto, i) => {
          const ultima = i === vistas.length - 1 && resto > 0
          return (
            <li key={foto.id} className={i === 0 ? 'tira-trabajos-item tira-trabajos-item--grande' : 'tira-trabajos-item'}>
              <Link
                to={ultima ? base : `${base}?foto=${encodeURIComponent(foto.id)}`}
                className="tira-trabajos-foto foto-marco"
                aria-label={ultima ? `Ver los ${lista.length} trabajos` : `Ver ${foto.titulo || 'trabajo'}`}
              >
                <Foto
                  src={foto.url}
                  alt=""
                  anchos={i === 0 ? [320, 640] : [160, 320]}
                  sizes={i === 0 ? '(min-width: 560px) 280px, 50vw' : '(min-width: 560px) 140px, 25vw'}
                  proporcion={1}
                />
                {ultima ? <span className="tira-trabajos-mas">+{resto}</span> : null}
                {i === 0 && foto.titulo ? <span className="tira-trabajos-titulo">{foto.titulo}</span> : null}
              </Link>
            </li>
          )
        })}
      </ul>
      <Link to={base} className="tira-trabajos-boton">
        Ver catálogo completo
        <ArrowRight size={17} strokeWidth={2.4} aria-hidden="true" />
      </Link>
    </div>
  )
}

export default TiraTrabajos
