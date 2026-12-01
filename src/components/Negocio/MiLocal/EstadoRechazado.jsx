import { useState } from 'react'
import { Flag, Send } from 'lucide-react'
import TalyPixel from '../../Ayuda/TalyPixel.jsx'
import { FORMAS_LEGALES } from '../../../data/tiposLocal.js'
import { guardarCambiosApi } from '../../../services/localesApi.js'
import { direccionCompleta, sincronizarMisLocales } from '../../../services/misLocales.js'
import '../../NuevoLocal/asistente.css'
import './miLocal.css'

/* Mi Negocio cuando el equipo pidió cambios (015/017): por qué, los datos
   concretos que señaló (con su nota) y, para los que se pueden cambiar aquí,
   el campo para corregirlos. Al reenviar, el servidor lo vuelve a poner en
   revisión. */

/* Lo que el equipo puede señalar y se corrige aquí mismo (campo del panel →
   dato del local). Fotos, horario o servicios se cambian en la ficha. */
const EDITABLES = {
  nombre: { clave: 'localName', max: 40 },
  descripcion: { clave: 'descripcion', max: 500, largo: true },
  calle: { clave: 'calle', max: 80 },
  entreCalles: { clave: 'entreCalles', max: 80 },
  referencia: { clave: 'referencia', max: 120 },
  direccion: { clave: 'calle', max: 80 },
  whatsapp: { clave: 'whatsapp', max: 30, tipo: 'tel' },
  telefono: { clave: 'telefono', max: 30, tipo: 'tel' },
  correoContacto: { clave: 'correoContacto', max: 80, tipo: 'email' },
  formaLegal: { clave: 'formaLegal', opciones: FORMAS_LEGALES },
}

function EstadoRechazado({ local, onCambio }) {
  const senalados = Array.isArray(local.rechazoSenalados) ? local.rechazoSenalados : []
  const editables = senalados.filter((s) => EDITABLES[s.campo])
  const [valores, setValores] = useState(() =>
    Object.fromEntries(editables.map((s) => [EDITABLES[s.campo].clave, local[EDITABLES[s.campo].clave] ?? ''])),
  )
  const primero = {}
  for (const s of editables) primero[EDITABLES[s.campo].clave] ??= s.campo
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  const reenviar = async () => {
    setError('')
    setEnviando(true)
    try {
      const cambios = {}
      for (const [clave, valor] of Object.entries(valores)) {
        const limpio = typeof valor === 'string' ? valor.trim() : valor
        if (clave === 'localName' && limpio.length < 2) throw new Error('El nombre tiene que tener al menos 2 letras.')
        cambios[clave] = limpio
      }
      if (cambios.calle !== undefined) {
        cambios.direccion = direccionCompleta({ calle: cambios.calle, provincia: local.provincia, municipio: local.municipio })
      }
      /* Sin nada que cambiar aquí (p. ej. eran fotos), se reenvía igual. */
      if (!Object.keys(cambios).length) cambios.localName = local.localName
      await guardarCambiosApi(local.id, cambios)
      await sincronizarMisLocales()
      onCambio()
    } catch (err) {
      setError(err?.message || 'No se pudo reenviar. Prueba otra vez.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="mi-local-estado" aria-labelledby="mi-local-rechazo-titulo">
      <div className="mi-local-estado-cabeza">
        <span className="mi-local-estado-taly" aria-hidden="true">
          <TalyPixel estado="pregunta" />
        </span>
        <span className="mi-local-estado-sello mi-local-estado-sello--rojo">Hay que cambiar algo</span>
        <h2 id="mi-local-rechazo-titulo" className="mi-local-estado-titulo">
          Revisamos {local.localName}
        </h2>
        {local.motivoRechazo && <p className="mi-local-estado-texto">«{local.motivoRechazo}»</p>}
      </div>

      {senalados.length > 0 && (
        <div className="mi-local-senalados">
          <h3>
            <Flag size={15} aria-hidden="true" /> Lo que te marcamos
          </h3>
          <ul>
            {senalados.map((s) => {
              /* Calle y dirección se corrigen en el mismo campo: solo una vez. */
              const editable = EDITABLES[s.campo] && primero[EDITABLES[s.campo].clave] === s.campo ? EDITABLES[s.campo] : null
              const esFoto = s.campo.startsWith('foto:')
              return (
                <li key={s.campo}>
                  <strong>{s.etiqueta}</strong>
                  {s.nota && <p className="mi-local-senalado-nota">{s.nota}</p>}
                  {esFoto && s.valor ? (
                    <img className="mi-local-senalado-foto" src={s.valor} alt={s.etiqueta} loading="lazy" />
                  ) : (
                    !editable && s.valor && <p className="mi-local-senalado-valor">Ahora pone: {s.valor}</p>
                  )}
                  {editable && (
                    <label className="campo">
                      <span className="campo-label">Corrígelo aquí</span>
                      {editable.opciones ? (
                        <select
                          className="campo-input"
                          value={valores[editable.clave] ?? ''}
                          onChange={(e) => setValores((v) => ({ ...v, [editable.clave]: e.target.value }))}
                        >
                          <option value="">Prefiero no decirlo</option>
                          {editable.opciones.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      ) : editable.largo ? (
                        <textarea
                          className="campo-input"
                          rows={3}
                          maxLength={editable.max}
                          value={valores[editable.clave] ?? ''}
                          onChange={(e) => setValores((v) => ({ ...v, [editable.clave]: e.target.value }))}
                        />
                      ) : (
                        <input
                          className="campo-input"
                          type={editable.tipo ?? 'text'}
                          maxLength={editable.max}
                          value={valores[editable.clave] ?? ''}
                          onChange={(e) => setValores((v) => ({ ...v, [editable.clave]: e.target.value }))}
                        />
                      )}
                    </label>
                  )}
                  {!editable && !EDITABLES[s.campo] && (
                    <p className="mi-local-senalado-valor">Esto se cambia en la ficha del local, al completarla.</p>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <p className="mi-local-estado-texto">
        Cuando lo tengas, reenvíalo y lo volvemos a mirar. Mientras, tu local no sale en Citaly.
      </p>
      {error && (
        <p className="mi-local-error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="boton-suave boton-suave--verde mi-local-reenviar" onClick={reenviar} disabled={enviando}>
        <Send size={16} strokeWidth={2.3} aria-hidden="true" />
        {enviando ? 'Enviando…' : 'Corregido: enviar de nuevo'}
      </button>
    </section>
  )
}

export default EstadoRechazado
