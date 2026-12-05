import { useState } from 'react'
import { Paintbrush, RotateCcw, X } from 'lucide-react'
import {
  ALINEACIONES,
  AMBIENTES,
  ANCHOS,
  DEGRADADOS,
  DISPOSICIONES,
  ESQUINAS,
  FONDOS_BLOQUE,
  MARCOS,
  POSICIONES_PORTADA,
  PROPORCIONES,
  SEPARACIONES,
  TEXTURAS,
  TIPOGRAFIAS,
  TIPOS_BLOQUE,
  esHex,
} from '../../utils/catalogo.js'
import { PRUEBAS_VACIAS } from './pruebas.js'
import './panelPruebas.css'

/* Panel de pruebas del catálogo: SOLO para ver diseños mientras lo
   construimos (en la demo y en desarrollo). No es el editor del dueño
   (Fase 2), pero usa las mismas listas cerradas: todo lo que se puede
   tocar aquí es lo que el dueño podrá tocar.

   Los cambios son "encima" del catálogo (no se guardan): aplicarPruebas()
   los mezcla y la página vuelve a pintar. */

const ACENTOS = ['#e11d48', '#db2777', '#a78bfa', '#0f766e', '#4d7c0f', '#9a3412', '#ca8a04', '#1c1917', '#2563eb', '#f97316']
const COLORES_FONDO = ['#f7f4ee', '#fbeff3', '#efe9df', '#eef0e6', '#0e0f10', '#120f1f', '#13232b', '#2b1d17']


function Chips({ titulo, opciones, valor, onElegir, claseOpcion }) {
  return (
    <fieldset className="pp-grupo">
      <legend>{titulo}</legend>
      <div className="pp-chips">
        {Object.entries(opciones).map(([id, nombre]) => (
          <button
            key={id}
            type="button"
            className={`pp-chip${valor === id ? ' pp-chip--activo' : ''}${claseOpcion ? ` ${claseOpcion(id)}` : ''}`}
            aria-pressed={valor === id}
            onClick={() => onElegir(id)}
          >
            {typeof nombre === 'string' ? nombre : nombre.nombre}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function Colores({ titulo, colores, valor, onElegir }) {
  return (
    <fieldset className="pp-grupo">
      <legend>{titulo}</legend>
      <div className="pp-colores">
        {colores.map((c) => (
          <button
            key={c}
            type="button"
            className={`pp-color${valor === c ? ' pp-color--activo' : ''}`}
            style={{ background: c }}
            aria-label={c}
            aria-pressed={valor === c}
            onClick={() => onElegir(c)}
          />
        ))}
        <label className="pp-color pp-color--libre" title="Color libre">
          <input
            type="color"
            value={esHex(valor) ? valor : '#888888'}
            onChange={(e) => esHex(e.target.value) && onElegir(e.target.value)}
            aria-label="Elegir cualquier color"
          />
        </label>
      </div>
    </fieldset>
  )
}

function PanelPruebasCatalogo({ catalogo, pruebas, onCambiar }) {
  const [abierto, setAbierto] = useState(false)
  const [bloqueId, setBloqueId] = useState(catalogo.bloques[0]?.id)
  const a = catalogo.ambiente
  const bloque = catalogo.bloques.find((b) => b.id === bloqueId) ?? catalogo.bloques[0]

  const ambiente = (cambios) => onCambiar({ ...pruebas, ambiente: { ...pruebas.ambiente, ...cambios } })
  const portada = (cambios) => onCambiar({ ...pruebas, portada: { ...pruebas.portada, ...cambios } })
  const deBloque = (cambios) =>
    onCambiar({
      ...pruebas,
      bloques: { ...pruebas.bloques, [bloque.id]: { ...pruebas.bloques[bloque.id], ...cambios } },
    })

  const fotosFondo = catalogo.fotos.filter((f) => f.rol !== 'antes').slice(0, 8)

  if (!abierto) {
    return (
      <button type="button" className="pp-abrir" onClick={() => setAbierto(true)}>
        <Paintbrush size={17} aria-hidden="true" />
        Probar diseño
      </button>
    )
  }

  return (
    <aside className="pp" aria-label="Probar diseño del catálogo">
      <header className="pp-cabecera">
        <div>
          <strong>Probar diseño</strong>
          <small>Vista de prueba · no se guarda</small>
        </div>
        <button type="button" className="pp-icono" onClick={() => onCambiar(PRUEBAS_VACIAS)} aria-label="Volver al diseño original" title="Volver al original">
          <RotateCcw size={17} />
        </button>
        <button type="button" className="pp-icono" onClick={() => setAbierto(false)} aria-label="Cerrar panel">
          <X size={18} />
        </button>
      </header>

      <div className="pp-cuerpo">
        <h3 className="pp-seccion">Todo el catálogo</h3>
        <Chips
          titulo="Ambiente"
          opciones={AMBIENTES}
          valor={a.base}
          onElegir={(base) =>
            ambiente({ base, acento: AMBIENTES[base].acento, fondo: { tipo: 'liso', color: AMBIENTES[base].fondo } })
          }
        />

        <Chips
          titulo="Fondo"
          opciones={{ liso: 'Color', degradado: 'Degradado', textura: 'Textura', foto: 'Foto' }}
          valor={a.fondo.tipo}
          onElegir={(tipo) => {
            if (tipo === 'liso') ambiente({ fondo: { tipo, color: AMBIENTES[a.base].fondo } })
            if (tipo === 'degradado') ambiente({ fondo: { tipo, id: 'atardecer' } })
            if (tipo === 'textura') ambiente({ fondo: { tipo, id: 'papel', color: AMBIENTES[a.base].fondo } })
            if (tipo === 'foto' && fotosFondo[0]) ambiente({ fondo: { tipo, url: fotosFondo[0].url } })
          }}
        />
        {a.fondo.tipo === 'liso' ? (
          <Colores titulo="Color del fondo" colores={COLORES_FONDO} valor={a.fondo.color} onElegir={(color) => ambiente({ fondo: { tipo: 'liso', color } })} />
        ) : null}
        {a.fondo.tipo === 'degradado' ? (
          <fieldset className="pp-grupo">
            <legend>Degradado</legend>
            <div className="pp-colores">
              {Object.entries(DEGRADADOS).map(([id, d]) => (
                <button
                  key={id}
                  type="button"
                  className={`pp-color pp-color--ancho${a.fondo.id === id ? ' pp-color--activo' : ''}`}
                  style={{ background: d.css }}
                  aria-label={d.nombre}
                  title={d.nombre}
                  aria-pressed={a.fondo.id === id}
                  onClick={() => ambiente({ fondo: { tipo: 'degradado', id } })}
                />
              ))}
            </div>
          </fieldset>
        ) : null}
        {a.fondo.tipo === 'textura' ? (
          <>
            <Chips titulo="Textura" opciones={TEXTURAS} valor={a.fondo.id} onElegir={(id) => ambiente({ fondo: { ...a.fondo, id } })} />
            <Colores titulo="Color bajo la textura" colores={COLORES_FONDO} valor={a.fondo.color} onElegir={(color) => ambiente({ fondo: { ...a.fondo, color } })} />
          </>
        ) : null}
        {a.fondo.tipo === 'foto' ? (
          <fieldset className="pp-grupo">
            <legend>Foto de fondo (de su catálogo)</legend>
            <div className="pp-fotos">
              {fotosFondo.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`pp-foto${a.fondo.url === f.url ? ' pp-color--activo' : ''}`}
                  style={{ backgroundImage: `url("${encodeURI(f.url.replace(/w=\d+/, 'w=120'))}")` }}
                  aria-label={f.titulo || 'Foto'}
                  onClick={() => ambiente({ fondo: { tipo: 'foto', url: f.url } })}
                />
              ))}
            </div>
          </fieldset>
        ) : null}

        <Colores titulo="Color de acento" colores={ACENTOS} valor={a.acento} onElegir={(acento) => ambiente({ acento })} />
        <Chips
          titulo="Tipografía"
          opciones={TIPOGRAFIAS}
          valor={a.tipografia}
          onElegir={(tipografia) => ambiente({ tipografia })}
          claseOpcion={(id) => `pp-chip--tipo-${id}`}
        />
        <Chips titulo="Esquinas" opciones={ESQUINAS} valor={a.esquinas} onElegir={(esquinas) => ambiente({ esquinas })} />
        <Chips titulo="Separación" opciones={SEPARACIONES} valor={a.separacion} onElegir={(separacion) => ambiente({ separacion })} />
        {catalogo.portada ? (
          <Chips titulo="Texto de la portada" opciones={POSICIONES_PORTADA} valor={catalogo.portada.posicion} onElegir={(posicion) => portada({ posicion })} />
        ) : null}

        {bloque ? (
          <>
            <h3 className="pp-seccion">Un bloque</h3>
            <label className="pp-grupo pp-select">
              <span>Bloque</span>
              <select value={bloque.id} onChange={(e) => setBloqueId(e.target.value)}>
                {catalogo.bloques.map((b) => (
                  <option key={b.id} value={b.id}>
                    {TIPOS_BLOQUE[b.tipo]} · {b.titulo || 'sin título'}
                  </option>
                ))}
              </select>
            </label>
            {bloque.tipo === 'galeria' || bloque.tipo === 'estilo' ? (
              <>
                <Chips titulo="Disposición" opciones={DISPOSICIONES} valor={bloque.disposicion} onElegir={(disposicion) => deBloque({ disposicion })} />
                <Chips titulo="Marco de las fotos" opciones={MARCOS} valor={bloque.marco} onElegir={(marco) => deBloque({ marco })} />
                <Chips titulo="Proporción" opciones={PROPORCIONES} valor={bloque.proporcion} onElegir={(proporcion) => deBloque({ proporcion })} />
              </>
            ) : null}
            <Chips titulo="Fondo del bloque" opciones={FONDOS_BLOQUE} valor={bloque.fondo} onElegir={(fondo) => deBloque({ fondo })} />
            <Chips titulo="Texto" opciones={ALINEACIONES} valor={bloque.alineacion} onElegir={(alineacion) => deBloque({ alineacion })} />
            <Chips titulo="Ancho" opciones={ANCHOS} valor={bloque.ancho} onElegir={(ancho) => deBloque({ ancho })} />
            <label className="pp-grupo pp-check">
              <input type="checkbox" checked={bloque.visible} onChange={(e) => deBloque({ visible: e.target.checked })} />
              <span>Bloque visible</span>
            </label>
          </>
        ) : null}
      </div>
    </aside>
  )
}

export default PanelPruebasCatalogo
