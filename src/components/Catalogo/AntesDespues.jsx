import { useState } from 'react'
import { Reply } from 'lucide-react'
import Foto from '../Foto/Foto.jsx'

/* Antes / después con una línea que se arrastra. El control de verdad es un
   <input type="range"> invisible encima de todo: funciona con dedo, ratón y
   teclado (flechas) y lo leen los lectores de pantalla, sin código propio de
   arrastre. La foto de "después" va encima, recortada con clip-path. */

function AntesDespues({ antes, despues, onQuiero, onAbrir }) {
  const [corte, setCorte] = useState(50)

  return (
    <div className="cat-ad">
      <div className="cat-ad-marco foto-marco" style={{ '--corte': `${corte}%` }}>
        <span className={`cat-ad-capa${antes.demoAntes ? ' cat-foto--demo-antes' : ''}`}>
          <Foto src={antes.url} alt="Antes" anchos={[480, 800, 1100]} sizes="(min-width: 760px) 720px, 100vw" proporcion={1} />
        </span>
        <span className="cat-ad-capa cat-ad-capa--despues">
          <Foto src={despues.url} alt="Después" anchos={[480, 800, 1100]} sizes="(min-width: 760px) 720px, 100vw" proporcion={1} />
        </span>
        <span className="cat-ad-etiqueta cat-ad-etiqueta--antes" aria-hidden="true">
          Antes
        </span>
        <span className="cat-ad-etiqueta cat-ad-etiqueta--despues" aria-hidden="true">
          Después
        </span>
        <span className="cat-ad-linea" aria-hidden="true">
          <span className="cat-ad-tirador">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </span>
        <input
          type="range"
          min="0"
          max="100"
          value={corte}
          onChange={(e) => setCorte(Number(e.target.value))}
          className="cat-ad-control"
          aria-label="Desliza para comparar antes y después"
          aria-valuetext={`Se ve un ${corte} % del antes`}
        />
      </div>
      <div className="cat-ad-acciones">
        {onAbrir ? (
          <button type="button" className="cat-enlace" onClick={() => onAbrir(despues.id)}>
            Ver el resultado en grande
          </button>
        ) : null}
        {onQuiero ? (
          <button type="button" className="cat-quiero cat-quiero--fijo" onClick={() => onQuiero(despues)}>
            <Reply size={15} strokeWidth={2.4} aria-hidden="true" />
            <span>Lo quiero así</span>
          </button>
        ) : null}
      </div>
    </div>
  )
}

export default AntesDespues
