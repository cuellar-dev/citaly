import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Check, Flag, X } from 'lucide-react'
import { FORMAS_LEGALES, getTipo } from '../../data/tiposLocal.js'
import { getMunicipio, getProvincia } from '../../data/cuba.js'
import { aprobarLocal, detalleLocal, rechazarLocal } from '../../services/equipo.js'
import './fichaRevision.css'

/* La ficha entera de un local en revisión, para juzgarlo con todo delante:
   lo que el dueño puso en el alta (también lo que los clientes no ven, como
   la forma legal), fotos, horario y servicios si ya los tiene, y su cuenta.

   Cada dato y cada foto se pueden SEÑALAR (con una nota opcional). Al pedir
   cambios, el dueño recibe justo esos datos marcados en Mi Negocio. */

const DIAS = { l: 'Lunes', m: 'Martes', x: 'Miércoles', j: 'Jueves', v: 'Viernes', s: 'Sábado', d: 'Domingo' }
const ROLES = { dueno: 'Dueño', encargado: 'Encargado' }
const ESTADOS = { revision: 'En revisión', aprobado: 'Aprobado', rechazado: 'Rechazado' }
const ACCIONES = { local_aprobado: 'Aprobado', local_rechazado: 'Pidieron cambios' }

const fecha = (iso) =>
  iso ? new Date(iso).toLocaleString('es', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'
const siNo = (v) => (v === true ? 'Sí' : v === false ? 'No' : '—')
const hora = (v) => (v ? String(v).slice(0, 5) : '')

/* Lo de la ficha que ya sale arriba con su nombre; el resto va en «Otros datos». */
const FICHA_CONOCIDA = new Set([
  'tipo', 'localName', 'categoria', 'categoriaOtra', 'formaLegal', 'provincia', 'municipio', 'calle', 'entreCalles',
  'referencia', 'direccion', 'whatsapp', 'telefono', 'correoContacto', 'declaraDueno', 'aceptaNormas', 'descripcion',
  'urls', 'url', 'dias', 'comentarios', 'plano', 'lat', 'lng', 'lugar', 'suscripcion', 'propio', 'duenoId', 'estado',
  'completado', 'pasoCompletar', 'creadoEn', 'aprobadoEn', 'oculto', 'servicios', 'iconos', 'points', 'opiniones',
  'horarioApertura', 'horarioCierre', 'intervaloMinutos', 'id',
])

function textoOtro(v) {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return siNo(v)
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

function Dato({ campo, etiqueta, valor, enlace, senalado, antes, onSenalar, onNota }) {
  const vacio = valor === null || valor === undefined || valor === '' || valor === '—'
  return (
    <li className={`ficha-dato${senalado ? ' ficha-dato--senalado' : ''}`}>
      <div className="ficha-dato-fila">
        <div className="ficha-dato-textos">
          <span className="ficha-dato-etiqueta">
            {etiqueta}
            {antes && <span className="ficha-dato-antes">señalado la vez anterior</span>}
          </span>
          <span className={`ficha-dato-valor${vacio ? ' ficha-dato-valor--vacio' : ''}`}>
            {vacio ? 'Sin rellenar' : enlace ? <a href={enlace} target="_blank" rel="noreferrer noopener">{valor}</a> : valor}
          </span>
        </div>
        {onSenalar && (
          <button
            type="button"
            className="ficha-senalar"
            aria-pressed={Boolean(senalado)}
            aria-label={senalado ? `Quitar la marca de ${etiqueta}` : `Señalar ${etiqueta}`}
            onClick={() => onSenalar(campo, etiqueta, vacio ? null : String(valor))}
          >
            <Flag size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      {senalado && (
        <input
          className="equipo-input ficha-nota"
          placeholder="¿Qué pasa con esto? (opcional)"
          maxLength={200}
          value={senalado.nota ?? ''}
          onChange={(e) => onNota(campo, e.target.value)}
        />
      )}
    </li>
  )
}

function Bloque({ titulo, children }) {
  return (
    <section className="ficha-bloque">
      <h3>{titulo}</h3>
      <ul className="ficha-lista">{children}</ul>
    </section>
  )
}

function FichaRevision({ localId, llamar, onVolver, onHecho }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [senalados, setSenalados] = useState({})
  const [foto, setFoto] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [pidiendo, setPidiendo] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [errorAccion, setErrorAccion] = useState('')

  useEffect(() => {
    let vivo = true
    llamar(() => detalleLocal(localId))
      .then((d) => vivo && setDatos(d))
      .catch((err) => vivo && setError(err?.message || 'No pudimos cargar el local.'))
    return () => {
      vivo = false
    }
  }, [localId, llamar])

  const antes = useMemo(
    () => new Set((datos?.local.rechazo_senalados ?? []).map((s) => s.campo)),
    [datos],
  )

  if (error) {
    return (
      <div className="equipo-seccion">
        <button type="button" className="equipo-enlace" onClick={onVolver}>
          <ArrowLeft size={15} aria-hidden="true" /> Volver a la cola
        </button>
        <p className="equipo-error" role="alert">{error}</p>
      </div>
    )
  }
  if (!datos) return <p className="equipo-nota" role="status">Cargando el local…</p>

  const { local, imagenes, horarios, servicios, amenidades, mesas, miembros, historial, es_mio: esMio } = datos
  const f = local.ficha ?? {}
  const tipo = getTipo(local.tipo)
  const provincia = getProvincia(f.provincia ?? local.provincia)
  const municipio = getMunicipio(f.provincia ?? local.provincia, f.municipio)
  const formaLegal = FORMAS_LEGALES.find((x) => x.id === f.formaLegal)?.label ?? (f.formaLegal ? f.formaLegal : null)
  const fotos = imagenes.length ? imagenes.map((i) => i.url) : Array.isArray(f.urls) ? f.urls : []
  const otros = Object.entries(f).filter(([k]) => !FICHA_CONOCIDA.has(k))
  const soloDigitos = (t) => String(t ?? '').replace(/\D/g, '')

  const senalar = (campo, etiqueta, valor) =>
    setSenalados((s) => {
      const nuevo = { ...s }
      if (nuevo[campo]) delete nuevo[campo]
      else nuevo[campo] = { campo, etiqueta, valor, nota: '' }
      return nuevo
    })
  const anotar = (campo, nota) => setSenalados((s) => ({ ...s, [campo]: { ...s[campo], nota } }))
  const dato = (campo, etiqueta, valor, extra = {}) => (
    <Dato
      key={campo}
      campo={campo}
      etiqueta={etiqueta}
      valor={valor}
      senalado={senalados[campo]}
      antes={antes.has(campo)}
      onSenalar={esMio ? null : senalar}
      onNota={anotar}
      {...extra}
    />
  )

  const lista = Object.values(senalados)
  const accion = async (fn) => {
    setErrorAccion('')
    setEnviando(true)
    try {
      await llamar(fn)
      onHecho(localId)
    } catch (err) {
      setErrorAccion(err?.message || 'No se pudo completar.')
    } finally {
      setEnviando(false)
    }
  }
  const pedirCambios = () =>
    accion(() =>
      rechazarLocal(
        localId,
        mensaje.trim(),
        lista.map((s) => ({ ...s, nota: s.nota?.trim() || null })),
      ),
    )

  return (
    <div className="ficha">
      <button type="button" className="equipo-enlace" onClick={onVolver}>
        <ArrowLeft size={15} aria-hidden="true" /> Volver a la cola
      </button>

      <header className="ficha-cabecera">
        <h2>{local.nombre}</h2>
        <p className="equipo-nota">
          {tipo?.nombre ?? local.tipo} · {ESTADOS[local.estado] ?? local.estado} · creado {fecha(local.creado_en)} · último
          cambio {fecha(local.actualizado_en)}
        </p>
        {esMio && <p className="equipo-error">Es un local tuyo: lo tiene que revisar otra persona del equipo.</p>}
      </header>

      {local.motivo_rechazo && (
        <div className="ficha-anterior">
          <strong>La vez anterior le pedimos:</strong>
          <p>«{local.motivo_rechazo}»</p>
          {local.rechazo_senalados?.length > 0 && (
            <ul>
              {local.rechazo_senalados.map((s) => (
                <li key={s.campo}>
                  {s.etiqueta}
                  {s.nota && `: ${s.nota}`}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <p className="equipo-nota">
        Toca la <Flag size={13} aria-label="bandera" /> de lo que no esté bien. Al pedir cambios, el dueño lo verá marcado.
      </p>

      <Bloque titulo="El local">
        {dato('nombre', 'Nombre', local.nombre)}
        {dato('tipo', 'Tipo', tipo?.nombre ?? local.tipo)}
        {dato('categoria', 'Categoría', local.categoria_nombre ?? f.categoria)}
        {f.categoriaOtra && dato('categoriaOtra', 'Categoría que propone', f.categoriaOtra)}
        {dato('formaLegal', 'Forma legal (solo la vemos nosotros)', formaLegal ?? 'Prefirió no decirlo')}
        {dato('descripcion', 'Descripción', local.descripcion)}
      </Bloque>

      <Bloque titulo="Dónde está">
        {dato('provincia', 'Provincia', provincia?.nombre ?? local.provincia)}
        {dato('municipio', 'Municipio', municipio?.nombre ?? f.municipio)}
        {dato('calle', 'Calle y número', f.calle)}
        {dato('entreCalles', 'Entre calles', f.entreCalles)}
        {dato('referencia', 'Referencia', f.referencia)}
        {dato('direccion', 'Dirección completa', local.direccion)}
        {dato(
          'mapa',
          'Punto en el mapa',
          local.lat && local.lng ? `${Number(local.lat).toFixed(5)}, ${Number(local.lng).toFixed(5)}` : null,
          local.lat && local.lng
            ? { enlace: `https://www.openstreetmap.org/?mlat=${local.lat}&mlon=${local.lng}#map=18/${local.lat}/${local.lng}` }
            : {},
        )}
      </Bloque>

      <Bloque titulo="Contacto del local">
        {dato('whatsapp', 'WhatsApp', local.whatsapp, local.whatsapp ? { enlace: `https://wa.me/${soloDigitos(local.whatsapp)}` } : {})}
        {dato('telefono', 'Teléfono fijo', local.telefono)}
        {dato('correoContacto', 'Correo de contacto', f.correoContacto, f.correoContacto ? { enlace: `mailto:${f.correoContacto}` } : {})}
        {dato('declaraDueno', 'Dice que es el dueño o tiene permiso', siNo(f.declaraDueno))}
        {dato('aceptaNormas', 'Aceptó las normas de Citaly', siNo(f.aceptaNormas))}
      </Bloque>

      <section className="ficha-bloque">
        <h3>Fotos {fotos.length > 0 && `(${fotos.length})`}</h3>
        {fotos.length ? (
          <ul className="ficha-fotos">
            {fotos.map((url, i) => {
              const campo = `foto:${i}`
              const marcada = senalados[campo]
              return (
                <li key={url} className={marcada ? 'ficha-foto--senalada' : undefined}>
                  <button type="button" className="ficha-foto" onClick={() => setFoto(url)} aria-label={`Ver la foto ${i + 1} en grande`}>
                    <img src={url} alt={`Foto ${i + 1} de ${local.nombre}`} loading="lazy" />
                  </button>
                  {!esMio && (
                    <button
                      type="button"
                      className="ficha-senalar ficha-senalar--foto"
                      aria-pressed={Boolean(marcada)}
                      aria-label={marcada ? `Quitar la marca de la foto ${i + 1}` : `Señalar la foto ${i + 1}`}
                      onClick={() => senalar(campo, `Foto ${i + 1}`, url)}
                    >
                      <Flag size={15} aria-hidden="true" />
                    </button>
                  )}
                  {antes.has(campo) && <span className="ficha-dato-antes">antes</span>}
                  {marcada && (
                    <input
                      className="equipo-input ficha-nota"
                      placeholder="¿Qué le pasa?"
                      maxLength={200}
                      value={marcada.nota ?? ''}
                      onChange={(e) => anotar(campo, e.target.value)}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="equipo-nota">Todavía no ha subido fotos. Las pone al completar la ficha, después de aprobarlo.</p>
        )}
      </section>

      {(horarios.length > 0 || servicios.length > 0 || amenidades.length > 0 || mesas > 0) && (
        <Bloque titulo="Lo que ya completó">
          {horarios.length > 0 &&
            dato(
              'horario',
              'Horario',
              horarios
                .map((h) => `${DIAS[h.dia_semana]}: ${h.cerrado || !h.abre ? 'cerrado' : `${hora(h.abre)}–${hora(h.cierra)}`}`)
                .join(' · '),
            )}
          {dato('intervalo', 'Turnos cada', `${local.intervalo_minutos} min`)}
          {servicios.map((s) =>
            dato(
              `servicio:${s.id}`,
              `Servicio: ${s.nombre}`,
              `${Number(s.precio)} CUP · ${s.duracion_minutos} min${s.nota ? ` · ${s.nota}` : ''}${s.activo ? '' : ' · desactivado'}`,
            ),
          )}
          {amenidades.length > 0 && dato('comodidades', 'Comodidades', amenidades.map((a) => a.nombre).join(', '))}
          {mesas > 0 && dato('plano', 'Plano de sala', `${mesas} mesas`)}
        </Bloque>
      )}

      {otros.length > 0 && (
        <Bloque titulo="Otros datos de la ficha">
          {otros.map(([k, v]) => dato(`ficha.${k}`.slice(0, 40), k, textoOtro(v)))}
        </Bloque>
      )}

      {miembros.map((m) => (
        <section key={m.id} className="ficha-bloque">
          <h3>
            {ROLES[m.rol] ?? m.rol}: {m.nombre}
          </h3>
          <div className="ficha-persona">
            {m.foto ? <img src={m.foto} alt="" className="ficha-persona-foto" /> : <span className="ficha-persona-foto ficha-persona-foto--vacia" aria-hidden="true">{m.nombre?.[0]}</span>}
            <dl className="ficha-persona-datos">
              <div><dt>Correo</dt><dd>{m.email} {m.correo_verificado ? '· confirmado' : '· sin confirmar'}</dd></div>
              <div><dt>Teléfono</dt><dd>{m.telefono || '—'}</dd></div>
              <div><dt>Entra con</dt><dd>{(m.entra_con ?? []).map((p) => (p === 'credential' ? 'contraseña' : p === 'google' ? 'Google' : p)).join(' y ') || '—'}</dd></div>
              <div><dt>Cuenta creada</dt><dd>{fecha(m.cuenta_creada)}</dd></div>
              <div><dt>Última actividad</dt><dd>{fecha(m.ultima_actividad)}</dd></div>
              <div><dt>Como cliente</dt><dd>{m.citas_como_cliente?.total ?? 0} citas, {m.citas_como_cliente?.canceladas ?? 0} canceladas</dd></div>
              <div>
                <dt>Otros locales</dt>
                <dd>
                  {m.otros_locales.length
                    ? m.otros_locales.map((o) => `${o.nombre} (${ESTADOS[o.estado] ?? o.estado})`).join(', ')
                    : 'Ninguno'}
                </dd>
              </div>
            </dl>
          </div>
        </section>
      ))}

      {historial.length > 0 && (
        <section className="ficha-bloque">
          <h3>Lo que el equipo ya hizo con este local</h3>
          <ul className="equipo-registro">
            {historial.map((h) => (
              <li key={h.id}>
                <span className="equipo-registro-que">{ACCIONES[h.accion] ?? h.accion}</span>
                {h.detalle?.motivo && <span className="equipo-registro-detalle">«{h.detalle.motivo}»</span>}
                {h.detalle?.senalados?.length > 0 && (
                  <span className="equipo-registro-detalle">
                    Señaló: {h.detalle.senalados.map((s) => s.etiqueta).join(', ')}
                  </span>
                )}
                <span className="equipo-registro-quien">
                  {h.usuario_email} · {fecha(h.creado_en)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!esMio && local.estado === 'revision' && (
        <div className="ficha-barra">
          {pidiendo ? (
            <div className="ficha-pedir">
              <strong>Pedir cambios a {local.nombre}</strong>
              {lista.length > 0 ? (
                <ul className="ficha-pedir-lista">
                  {lista.map((s) => (
                    <li key={s.campo}>
                      <b>{s.etiqueta}</b>
                      {s.nota?.trim() && `: ${s.nota.trim()}`}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="equipo-nota">No has señalado ningún dato: escribe qué tiene que cambiar.</p>
              )}
              <label className="equipo-campo">
                <span>Mensaje para el dueño {lista.length > 0 && '(opcional)'}</span>
                <textarea className="equipo-input" rows={3} maxLength={500} value={mensaje} onChange={(e) => setMensaje(e.target.value)} />
              </label>
              {errorAccion && <p className="equipo-error" role="alert">{errorAccion}</p>}
              <div className="equipo-acciones">
                <button type="button" className="equipo-boton equipo-boton--suave" onClick={() => setPidiendo(false)} disabled={enviando}>
                  Volver
                </button>
                <button
                  type="button"
                  className="equipo-boton equipo-boton--peligro"
                  disabled={enviando || (!lista.length && mensaje.trim().length < 5)}
                  onClick={pedirCambios}
                >
                  Mandar al dueño
                </button>
              </div>
            </div>
          ) : (
            <>
              <span className="ficha-barra-cuenta">
                {lista.length ? `${lista.length} ${lista.length === 1 ? 'dato señalado' : 'datos señalados'}` : 'Nada señalado'}
              </span>
              {errorAccion && <p className="equipo-error" role="alert">{errorAccion}</p>}
              <div className="equipo-acciones">
                <button type="button" className="equipo-boton equipo-boton--suave" onClick={() => setPidiendo(true)} disabled={enviando}>
                  <X size={16} aria-hidden="true" /> Pedir cambios
                </button>
                <button
                  type="button"
                  className="equipo-boton"
                  onClick={() => accion(() => aprobarLocal(localId))}
                  disabled={enviando || lista.length > 0}
                  title={lista.length ? 'Has señalado datos: pide cambios o quita las marcas' : undefined}
                >
                  <Check size={16} aria-hidden="true" /> Aprobar
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {foto && (
        <div className="ficha-visor" role="dialog" aria-modal="true" aria-label="Foto en grande" onClick={() => setFoto(null)}>
          <img src={foto} alt="" />
          <button type="button" className="ficha-visor-cerrar" aria-label="Cerrar" onClick={() => setFoto(null)}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}

export default FichaRevision
