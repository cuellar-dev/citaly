import { ArrowRight, Reply } from 'lucide-react'
import Foto from '../Foto/Foto.jsx'
import AntesDespues from './AntesDespues.jsx'
import { PROPORCION_NUM, clasesAmbiente, servicioDe, varsAmbiente } from '../../utils/catalogo.js'
import './catalogo.css'

/* El catálogo tal como lo ve el cliente. Recibe un catálogo YA normalizado
   (utils/catalogo.js): todas las clases y variables salen de listas cerradas.

   onAbrir(fotoId)    → abre la foto en grande (visor).
   onQuiero(foto)     → «Lo quiero así»: reservar con esa foto de referencia.
   onReservarServicio(servicioId) → el botón de un bloque de estilo. */

const ANCHOS_FOTO = [320, 640, 960]

/* Cuánto ocupa cada foto en pantalla, para que el navegador pida la justa. */
const SIZES = {
  cuadricula2: '(min-width: 760px) 360px, 50vw',
  cuadricula3: '(min-width: 760px) 240px, 33vw',
  mosaico: '(min-width: 760px) 360px, 50vw',
  carrusel: '(min-width: 760px) 320px, 72vw',
  destacada: '(min-width: 760px) 720px, 100vw',
  tira: '(min-width: 760px) 220px, 44vw',
}

function FotoTrabajo({ foto, bloque, indice, onAbrir, onQuiero, grande = false }) {
  const proporcion = PROPORCION_NUM[bloque.proporcion]
  /* Con texto solo donde la foto es ancha; en las pequeñas, solo el icono. */
  const conTexto = grande || bloque.disposicion === 'carrusel'
  return (
    <figure className={`cat-foto cat-foto--marco-${bloque.marco}${grande ? ' cat-foto--grande' : ''}`} style={{ '--n': indice }}>
      <button
        type="button"
        className="cat-foto-abrir"
        onClick={() => onAbrir?.(foto.id)}
        aria-label={`Ver en grande: ${foto.titulo || 'trabajo'}`}
      >
        <span
          className={`cat-foto-marco foto-marco${foto.demoAntes ? ' cat-foto--demo-antes' : ''}`}
          style={proporcion ? { aspectRatio: `1 / ${proporcion}` } : undefined}
        >
          <Foto
            src={foto.url}
            alt={foto.titulo || 'Trabajo del local'}
            anchos={ANCHOS_FOTO}
            sizes={grande ? SIZES.destacada : SIZES[bloque.disposicion]}
            proporcion={proporcion ?? undefined}
          />
        </span>
        {bloque.marco === 'polaroid' ? <span className="cat-foto-pie">{foto.titulo || ' '}</span> : null}
      </button>
      {onQuiero ? (
        <button
          type="button"
          className={`cat-quiero${conTexto ? '' : ' cat-quiero--icono'}`}
          onClick={() => onQuiero(foto)}
          aria-label={`Lo quiero así: ${foto.titulo || 'este trabajo'}`}
        >
          <Reply size={15} strokeWidth={2.4} aria-hidden="true" />
          {conTexto ? <span>Lo quiero así</span> : null}
        </button>
      ) : null}
      {foto.disponible != null ? (
        <span className={`cat-disponible${foto.disponible ? '' : ' cat-disponible--no'}`}>
          {foto.disponible ? 'Disponible' : 'Ya hecho'}
        </span>
      ) : null}
    </figure>
  )
}

function FotosBloque({ bloque, onAbrir, onQuiero }) {
  const fotos = bloque.fotos.filter((f) => f.rol !== 'antes')
  return (
    <div className={`cat-fotos cat-fotos--${bloque.disposicion}`}>
      {fotos.map((foto, i) => (
        <FotoTrabajo
          key={foto.id}
          foto={foto}
          bloque={bloque}
          indice={i}
          grande={bloque.disposicion === 'destacada' && i === 0}
          onAbrir={onAbrir}
          onQuiero={onQuiero}
        />
      ))}
    </div>
  )
}

function CabeceraBloque({ bloque, etiqueta }) {
  if (!bloque.titulo && !bloque.texto) return null
  return (
    <header className="cat-bloque-cabecera">
      {etiqueta ? <span className="cat-bloque-etiqueta">{etiqueta}</span> : null}
      {bloque.titulo ? <h2 className="cat-bloque-titulo">{bloque.titulo}</h2> : null}
      {bloque.texto ? <p className="cat-bloque-texto">{bloque.texto}</p> : null}
    </header>
  )
}

function BotonServicio({ bloque, servicios, onReservarServicio, texto = 'Reservar este estilo' }) {
  const servicio = servicioDe(servicios, bloque.servicioId)
  if (!servicio || !onReservarServicio) return null
  return (
    <div className="cat-bloque-accion">
      <button type="button" className="cat-boton cat-boton--estilo" onClick={() => onReservarServicio(bloque.servicioId)}>
        <span>{texto}</span>
        <span className="cat-boton-flecha" aria-hidden="true">
          <ArrowRight size={16} strokeWidth={2.6} />
        </span>
      </button>
      <span className="cat-bloque-precio">
        <span>{servicio.nombre}</span>
        <strong>{servicio.precio ? `desde ${servicio.precio} CUP` : 'gratis'}</strong>
      </span>
    </div>
  )
}

function Bloque({ bloque, servicios, onAbrir, onQuiero, onReservarServicio }) {
  const clases = [
    'cat-bloque',
    `cat-bloque--${bloque.tipo}`,
    `cat-bloque--fondo-${bloque.fondo}`,
    `cat-bloque--alinear-${bloque.alineacion}`,
    `cat-bloque--anim-${bloque.animacion}`,
    `cat-bloque--ancho-${bloque.ancho}`,
  ].join(' ')

  if (bloque.tipo === 'antesDespues') {
    const antes = bloque.fotos.find((f) => f.rol === 'antes') ?? bloque.fotos[0]
    const despues = bloque.fotos.find((f) => f.rol === 'despues') ?? bloque.fotos[1]
    return (
      <section className={clases}>
        <CabeceraBloque bloque={bloque} etiqueta="Antes y después" />
        {antes && despues ? (
          <AntesDespues antes={antes} despues={despues} onQuiero={onQuiero} onAbrir={onAbrir} />
        ) : null}
      </section>
    )
  }

  if (bloque.tipo === 'proceso') {
    return (
      <section className={clases}>
        <CabeceraBloque bloque={bloque} etiqueta="Paso a paso" />
        <ol className="cat-proceso">
          {bloque.fotos.map((foto, i) => (
            <li key={foto.id} className="cat-proceso-paso">
              <span className="cat-proceso-numero" aria-hidden="true">
                {i + 1}
              </span>
              <FotoTrabajo foto={foto} bloque={{ ...bloque, proporcion: 'vertical' }} indice={i} onAbrir={onAbrir} />
              <span className="cat-proceso-texto">{foto.titulo || `Paso ${i + 1}`}</span>
            </li>
          ))}
        </ol>
      </section>
    )
  }

  return (
    <section className={clases}>
      <CabeceraBloque bloque={bloque} etiqueta={bloque.tipo === 'estilo' ? 'Estilo' : null} />
      <FotosBloque bloque={bloque} onAbrir={onAbrir} onQuiero={onQuiero} />
      {bloque.tipo === 'estilo' ? (
        <BotonServicio bloque={bloque} servicios={servicios} onReservarServicio={onReservarServicio} />
      ) : null}
    </section>
  )
}

function Portada({ portada, nombre, onAbrir }) {
  return (
    <header className={`cat-portada cat-portada--${portada.posicion}`}>
      <button
        type="button"
        className="cat-portada-foto foto-marco"
        onClick={() => onAbrir?.(portada.foto.id)}
        aria-label={`Ver en grande: ${portada.foto.titulo || 'portada'}`}
      >
        <Foto src={portada.foto.url} alt="" anchos={[640, 960, 1400]} sizes="(min-width: 960px) 960px, 100vw" prioridad />
      </button>
      <div className="cat-portada-texto">
        <span className="cat-portada-nombre">{nombre}</span>
        {portada.frase ? <p className="cat-portada-frase">{portada.frase}</p> : null}
      </div>
    </header>
  )
}

function CatalogoVista({ catalogo, nombre, servicios, onAbrir, onQuiero, onReservarServicio, children }) {
  return (
    <div className={clasesAmbiente(catalogo.ambiente)} style={varsAmbiente(catalogo.ambiente)}>
      {children}
      {catalogo.portada ? <Portada portada={catalogo.portada} nombre={nombre} onAbrir={onAbrir} /> : null}
      <div className="cat-bloques">
        {catalogo.bloques
          .filter((b) => b.visible)
          .map((bloque) => (
            <Bloque
              key={bloque.id}
              bloque={bloque}
              servicios={servicios}
              onAbrir={onAbrir}
              onQuiero={onQuiero}
              onReservarServicio={onReservarServicio}
            />
          ))}
      </div>
    </div>
  )
}

export default CatalogoVista
