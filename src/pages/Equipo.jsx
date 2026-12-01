import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Check, ClipboardList, Copy, KeyRound, Lock, LogOut, RotateCcw, ShieldCheck, Store, UserPlus, Users, X } from 'lucide-react'
import { PaginaEsqueleto } from '../components/Esqueletos/Esqueletos.jsx'
import { hayApi } from '../services/api.js'
import {
  ETIQUETAS_ACCION,
  aprobarLocal,
  cambiarRol,
  cerrarPanel,
  colaRevision,
  confirmarActivacion,
  empezarActivacion,
  estadoEquipo,
  leerAuditoria,
  listarEquipo,
  nuevosCodigosRespaldo,
  rechazarLocal,
  resetearCodigo,
  secretoLegible,
  verificarCodigo,
  verificarRespaldo,
} from '../services/equipo.js'
import './equipo.css'

/* Panel del equipo de Citaly (/equipo). Lo ven solo los superadmin (los
   socios) y los agente (empleados que revisan locales). Tres puertas, en
   este orden, y el servidor las vuelve a comprobar en cada petición:
     1. activar el código de seguridad (Google Authenticator), una vez;
     2. escribir el código, cada 8 horas o al cambiar de sesión;
     3. el panel: revisar locales, el equipo (superadmin) y el registro.
   Detalle: docs/panel-seguro.md. */

const hora = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) : ''
const fechaHora = (iso) =>
  iso ? new Date(iso).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''

/* Si el servidor dice que falta el código (o activarlo), se vuelve a la
   puerta que toca sin perder la pantalla. */
function useLlamada(onAcceso) {
  return useCallback(
    async (fn) => {
      try {
        return await fn()
      } catch (error) {
        if (error?.code === 'ADMIN_VERIFICACION_REQUERIDA' || error?.code === 'ADMIN_2FA_REQUERIDO') onAcceso()
        throw error
      }
    },
    [onAcceso],
  )
}

function CampoCodigo({ valor, onCambio, respaldo, autoFocus = true }) {
  return (
    <label className="equipo-campo">
      <span>{respaldo ? 'Código de respaldo' : 'Código de 6 números'}</span>
      <input
        className={`equipo-input${respaldo ? '' : ' equipo-input--codigo'}`}
        name="codigo"
        autoComplete="one-time-code"
        inputMode={respaldo ? 'text' : 'numeric'}
        maxLength={respaldo ? 24 : 6}
        autoFocus={autoFocus}
        value={valor}
        onChange={(e) => onCambio(respaldo ? e.target.value : e.target.value.replace(/\D/g, ''))}
      />
    </label>
  )
}

function CodigosRespaldo({ codigos }) {
  const [copiado, setCopiado] = useState(false)
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(codigos.join('\n'))
      setCopiado(true)
    } catch {
      setCopiado(false)
    }
  }
  return (
    <div className="equipo-respaldo">
      <ol className="equipo-respaldo-lista">
        {codigos.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
      <button type="button" className="equipo-boton equipo-boton--suave" onClick={copiar}>
        {copiado ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        {copiado ? 'Copiados' : 'Copiar los códigos'}
      </button>
    </div>
  )
}

/* ---------- Puerta 1: activar el código ---------- */

function ActivarCodigo({ onListo }) {
  const [paso, setPaso] = useState('clave')
  const [clave, setClave] = useState('')
  const [alta, setAlta] = useState(null)
  const [guardados, setGuardados] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const con = async (fn) => {
    setError('')
    setEnviando(true)
    try {
      await fn()
    } catch (err) {
      setError(err?.message || 'No se pudo completar.')
    } finally {
      setEnviando(false)
    }
  }

  if (paso === 'clave') {
    return (
      <form
        className="equipo-puerta"
        onSubmit={(e) => {
          e.preventDefault()
          con(async () => {
            setAlta(await empezarActivacion(clave))
            setClave('')
            setPaso('qr')
          })
        }}
      >
        <ShieldCheck className="equipo-puerta-icono" size={30} aria-hidden="true" />
        <h2>Activa tu código de seguridad</h2>
        <p>
          El panel pide un código que cambia cada 30 segundos y solo genera tu móvil. Aunque alguien supiera tu
          contraseña, sin tu móvil no entra.
        </p>
        <ol className="equipo-pasos">
          <li>Instala Google Authenticator (o Aegis, Microsoft Authenticator…).</li>
          <li>Escanea el QR que te enseñamos ahora.</li>
          <li>Guarda los códigos de respaldo en papel.</li>
        </ol>
        <label className="equipo-campo">
          <span>Tu contraseña de Citaly</span>
          <input
            className="equipo-input"
            type="password"
            name="password"
            autoComplete="current-password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
          />
        </label>
        {error && <p className="equipo-error" role="alert">{error}</p>}
        <button type="submit" className="equipo-boton" disabled={enviando || !clave}>
          {enviando ? 'Un momento…' : 'Seguir'}
        </button>
      </form>
    )
  }

  return (
    <form
      className="equipo-puerta"
      onSubmit={(e) => {
        e.preventDefault()
        con(async () => {
          await confirmarActivacion(codigo)
          onListo()
        })
      }}
    >
      <h2>Escanea el QR</h2>
      <p>En la app, toca «+» y «Escanear un código QR».</p>
      <div className="equipo-qr">
        <QRCodeSVG value={alta.totpURI} size={196} marginSize={2} title="QR del código de seguridad de Citaly" />
      </div>
      <details className="equipo-detalles">
        <summary>No puedo escanearlo</summary>
        <p>
          Elige «Introducir una clave de configuración», pon «Citaly» como nombre y escribe esta clave (basado en el
          tiempo):
        </p>
        <code className="equipo-clave">{secretoLegible(alta.totpURI)}</code>
      </details>
      <h3>Tus códigos de respaldo</h3>
      <p>
        Si pierdes el móvil, entras con uno de estos. Cada uno vale una vez. Apúntalos en papel y guárdalos fuera del
        móvil: no los volverás a ver.
      </p>
      <CodigosRespaldo codigos={alta.backupCodes} />
      <label className="equipo-check">
        <input type="checkbox" checked={guardados} onChange={(e) => setGuardados(e.target.checked)} />
        <span>Ya los guardé</span>
      </label>
      <CampoCodigo valor={codigo} onCambio={setCodigo} autoFocus={false} />
      <p className="equipo-nota">Escribe el código que te sale ahora en la app para terminar.</p>
      {error && <p className="equipo-error" role="alert">{error}</p>}
      <button type="submit" className="equipo-boton" disabled={enviando || !guardados || codigo.length !== 6}>
        {enviando ? 'Un momento…' : 'Activar'}
      </button>
    </form>
  )
}

/* ---------- Puerta 2: el código ---------- */

function PedirCodigo({ onListo }) {
  const [codigo, setCodigo] = useState('')
  const [respaldo, setRespaldo] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    setEnviando(true)
    try {
      onListo(respaldo ? await verificarRespaldo(codigo.trim()) : await verificarCodigo(codigo))
    } catch (err) {
      setError(err?.message || 'No se pudo comprobar el código.')
      setCodigo('')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="equipo-puerta" onSubmit={enviar} noValidate>
      <Lock className="equipo-puerta-icono" size={28} aria-hidden="true" />
      <h2>Escribe tu código</h2>
      <p>
        {respaldo
          ? 'Uno de tus códigos de respaldo. Después de usarlo, ya no vale.'
          : 'Abre Google Authenticator y escribe el código de Citaly. El panel se queda abierto 8 horas en este dispositivo.'}
      </p>
      <CampoCodigo valor={codigo} onCambio={setCodigo} respaldo={respaldo} />
      {error && <p className="equipo-error" role="alert">{error}</p>}
      <button type="submit" className="equipo-boton" disabled={enviando || (!respaldo && codigo.length !== 6) || !codigo}>
        {enviando ? 'Comprobando…' : 'Abrir el panel'}
      </button>
      <button
        type="button"
        className="equipo-enlace"
        onClick={() => {
          setRespaldo((v) => !v)
          setCodigo('')
          setError('')
        }}
      >
        {respaldo ? 'Usar el código de la app' : 'No tengo el móvil: usar un código de respaldo'}
      </button>
    </form>
  )
}

/* ---------- Panel: revisión de locales ---------- */

function TarjetaRevision({ local, onHecho, llamar }) {
  const [rechazando, setRechazando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const accion = async (fn) => {
    setError('')
    setEnviando(true)
    try {
      await llamar(fn)
      onHecho(local.id)
    } catch (err) {
      setError(err?.message || 'No se pudo completar.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <li className="equipo-tarjeta">
      <div className="equipo-tarjeta-cabeza">
        <h3>{local.nombre}</h3>
        <span className="equipo-pastilla">{local.tipo === 'mesa' ? 'Mesas' : local.tipo === 'suscripcion' ? 'Mensual' : 'Citas'}</span>
      </div>
      <p className="equipo-tarjeta-datos">
        {[local.categoria_nombre, local.provincia, local.direccion].filter(Boolean).join(' · ')}
      </p>
      {local.descripcion && <p className="equipo-tarjeta-texto">{local.descripcion}</p>}
      <p className="equipo-tarjeta-datos">
        Dueño: {local.dueno_nombre ?? '—'} {local.dueno_email && `(${local.dueno_email})`} · enviado {fechaHora(local.actualizado_en ?? local.creado_en)}
      </p>
      {local.motivo_rechazo && <p className="equipo-tarjeta-antes">La vez anterior: «{local.motivo_rechazo}»</p>}
      {local.es_mio ? (
        <p className="equipo-nota">Es un local tuyo: lo tiene que revisar otra persona del equipo.</p>
      ) : rechazando ? (
        <form
          className="equipo-rechazo"
          onSubmit={(e) => {
            e.preventDefault()
            accion(() => rechazarLocal(local.id, motivo.trim()))
          }}
        >
          <label className="equipo-campo">
            <span>Qué tiene que cambiar (lo leerá el dueño)</span>
            <textarea
              className="equipo-input"
              rows={3}
              maxLength={500}
              autoFocus
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </label>
          <div className="equipo-acciones">
            <button type="button" className="equipo-boton equipo-boton--suave" onClick={() => setRechazando(false)} disabled={enviando}>
              Volver
            </button>
            <button type="submit" className="equipo-boton equipo-boton--peligro" disabled={enviando || motivo.trim().length < 5}>
              Mandar al dueño
            </button>
          </div>
        </form>
      ) : (
        <div className="equipo-acciones">
          <button type="button" className="equipo-boton equipo-boton--suave" onClick={() => setRechazando(true)} disabled={enviando}>
            <X size={16} aria-hidden="true" /> Pedir cambios
          </button>
          <button type="button" className="equipo-boton" onClick={() => accion(() => aprobarLocal(local.id))} disabled={enviando}>
            <Check size={16} aria-hidden="true" /> Aprobar
          </button>
        </div>
      )}
      {error && <p className="equipo-error" role="alert">{error}</p>}
    </li>
  )
}

function Revision({ llamar }) {
  const [locales, setLocales] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let vivo = true
    llamar(colaRevision)
      .then((l) => vivo && setLocales(l ?? []))
      .catch((err) => vivo && setError(err?.message || 'No pudimos cargar la cola.'))
    return () => {
      vivo = false
    }
  }, [llamar])

  if (error) return <p className="equipo-error" role="alert">{error}</p>
  if (!locales) return <p className="equipo-nota" role="status">Cargando la cola…</p>
  if (!locales.length) return <p className="equipo-vacio">No hay locales esperando revisión. Todo al día.</p>
  return (
    <ul className="equipo-lista">
      {locales.map((l) => (
        <TarjetaRevision key={l.id} local={l} llamar={llamar} onHecho={(id) => setLocales((ls) => ls.filter((x) => x.id !== id))} />
      ))}
    </ul>
  )
}

/* ---------- Panel: el equipo (superadmin) ---------- */

function GestionEquipo({ llamar }) {
  const [miembros, setMiembros] = useState(null)
  const [correo, setCorreo] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const cargar = useCallback(() => {
    llamar(listarEquipo)
      .then((m) => setMiembros(m ?? []))
      .catch((err) => setError(err?.message || 'No pudimos cargar el equipo.'))
  }, [llamar])

  useEffect(() => {
    cargar()
  }, [cargar])

  const accion = async (fn, texto) => {
    setError('')
    setMensaje('')
    setEnviando(true)
    try {
      await llamar(fn)
      setMensaje(texto)
      cargar()
    } catch (err) {
      setError(err?.message || 'No se pudo completar.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="equipo-seccion">
      <form
        className="equipo-anadir"
        onSubmit={(e) => {
          e.preventDefault()
          const email = correo.trim()
          accion(() => cambiarRol(email, 'agente'), `${email} ya es agente. Al entrar al panel activará su código.`).then(() => setCorreo(''))
        }}
      >
        <label className="equipo-campo">
          <span>Añadir un agente (tiene que tener cuenta en Citaly)</span>
          <input
            className="equipo-input"
            type="email"
            inputMode="email"
            placeholder="correo@ejemplo.com"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
          />
        </label>
        <button type="submit" className="equipo-boton" disabled={enviando || !correo.includes('@')}>
          <UserPlus size={16} aria-hidden="true" /> Añadir
        </button>
      </form>
      {mensaje && <p className="equipo-ok" role="status">{mensaje}</p>}
      {error && <p className="equipo-error" role="alert">{error}</p>}
      {!miembros ? (
        <p className="equipo-nota" role="status">Cargando…</p>
      ) : (
        <ul className="equipo-lista">
          {miembros.map((m) => (
            <li key={m.id} className="equipo-tarjeta">
              <div className="equipo-tarjeta-cabeza">
                <h3>{m.nombre}</h3>
                <span className={`equipo-pastilla${m.rol === 'superadmin' ? ' equipo-pastilla--fuerte' : ''}`}>
                  {m.rol === 'superadmin' ? 'Superadmin' : 'Agente'}
                </span>
              </div>
              <p className="equipo-tarjeta-datos">{m.email}</p>
              <p className="equipo-tarjeta-datos">
                {m.dos_pasos ? 'Código activado' : 'Sin código todavía'}
                {m.ultima_entrada && ` · última vez ${fechaHora(m.ultima_entrada)}`}
              </p>
              {m.rol === 'agente' && (
                <div className="equipo-acciones">
                  {m.dos_pasos && (
                    <button
                      type="button"
                      className="equipo-boton equipo-boton--suave"
                      disabled={enviando}
                      onClick={() => {
                        if (window.confirm(`¿Resetear el código de ${m.email}? Se cerrarán sus sesiones y tendrá que activarlo de nuevo.`)) {
                          accion(() => resetearCodigo(m.id), `Código de ${m.email} reseteado.`)
                        }
                      }}
                    >
                      <RotateCcw size={16} aria-hidden="true" /> Resetear código
                    </button>
                  )}
                  <button
                    type="button"
                    className="equipo-boton equipo-boton--peligro"
                    disabled={enviando}
                    onClick={() => {
                      if (window.confirm(`¿Quitar a ${m.email} del equipo?`)) {
                        accion(() => cambiarRol(m.email, 'cliente'), `${m.email} ya no es del equipo.`)
                      }
                    }}
                  >
                    Quitar del equipo
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="equipo-nota">
        Los superadmin solo se nombran o se quitan desde el servidor (<code>Database/Scripts/superadmin.js</code>).
      </p>
    </div>
  )
}

/* ---------- Panel: registro ---------- */

function detalleAuditoria(f) {
  const d = f.detalle ?? {}
  if (f.accion === 'rol_cambiado') return `${d.email}: ${d.de} → ${d.a}`
  if (f.accion === 'local_rechazado') return `${d.nombre}: «${d.motivo}»`
  if (f.accion === 'local_aprobado') return d.nombre
  if (f.accion === 'codigo_reseteado') return d.email
  if (d.metodo) return d.metodo === 'respaldo' ? 'con código de respaldo' : 'con la app'
  return ''
}

function Registro({ llamar, superadmin }) {
  const [filas, setFilas] = useState(null)
  const [siguiente, setSiguiente] = useState(null)
  const [error, setError] = useState('')

  const cargar = useCallback(
    (antes) =>
      llamar(() => leerAuditoria({ antes }))
        .then((r) => {
          setFilas((prev) => (antes ? [...(prev ?? []), ...r.filas] : r.filas))
          setSiguiente(r.siguiente)
        })
        .catch((err) => setError(err?.message || 'No pudimos cargar el registro.')),
    [llamar],
  )

  useEffect(() => {
    cargar()
  }, [cargar])

  if (error) return <p className="equipo-error" role="alert">{error}</p>
  if (!filas) return <p className="equipo-nota" role="status">Cargando…</p>
  return (
    <div className="equipo-seccion">
      <p className="equipo-nota">
        {superadmin ? 'Todo lo que hace el equipo.' : 'Lo que has hecho tú.'} Este registro no se puede cambiar ni borrar.
      </p>
      <ul className="equipo-registro">
        {filas.map((f) => (
          <li key={f.id} className={f.accion === 'codigo_fallido' ? 'equipo-registro--alerta' : undefined}>
            <span className="equipo-registro-que">{ETIQUETAS_ACCION[f.accion] ?? f.accion}</span>
            <span className="equipo-registro-detalle">{detalleAuditoria(f)}</span>
            <span className="equipo-registro-quien">
              {superadmin && `${f.usuario_email ?? '—'} · `}
              {fechaHora(f.creado_en)}
            </span>
          </li>
        ))}
      </ul>
      {siguiente && (
        <button type="button" className="equipo-boton equipo-boton--suave" onClick={() => cargar(siguiente)}>
          Ver más
        </button>
      )}
    </div>
  )
}

function NuevosRespaldo() {
  const [abierto, setAbierto] = useState(false)
  const [clave, setClave] = useState('')
  const [codigos, setCodigos] = useState(null)
  const [error, setError] = useState('')

  if (!abierto) {
    return (
      <button type="button" className="equipo-enlace" onClick={() => setAbierto(true)}>
        <KeyRound size={15} aria-hidden="true" /> Códigos de respaldo nuevos
      </button>
    )
  }
  if (codigos) {
    return (
      <div className="equipo-seccion">
        <p className="equipo-nota">Los anteriores ya no valen. Guarda estos en papel.</p>
        <CodigosRespaldo codigos={codigos} />
      </div>
    )
  }
  return (
    <form
      className="equipo-anadir"
      onSubmit={async (e) => {
        e.preventDefault()
        setError('')
        try {
          setCodigos((await nuevosCodigosRespaldo(clave)).backupCodes)
        } catch (err) {
          setError(err?.message || 'No se pudo completar.')
        }
      }}
    >
      <label className="equipo-campo">
        <span>Tu contraseña</span>
        <input className="equipo-input" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} />
      </label>
      <button type="submit" className="equipo-boton" disabled={!clave}>
        Generar
      </button>
      {error && <p className="equipo-error" role="alert">{error}</p>}
    </form>
  )
}

/* ---------- La página ---------- */

function Equipo() {
  const [estado, setEstado] = useState(null)
  const [error, setError] = useState('')
  const [pestana, setPestana] = useState('revision')

  const cargar = useCallback(() => {
    setError('')
    estadoEquipo()
      .then(setEstado)
      .catch((err) => setError(err?.message || 'No pudimos conectar con Citaly.'))
  }, [])

  useEffect(() => {
    let vivo = true
    estadoEquipo()
      .then((e) => vivo && setEstado(e))
      .catch((err) => vivo && setError(err?.message || 'No pudimos conectar con Citaly.'))
    return () => {
      vivo = false
    }
  }, [])

  const llamar = useLlamada(cargar)

  if (!hayApi) {
    return (
      <section className="equipo">
        <p className="equipo-vacio">El panel del equipo solo existe con el servidor de Citaly conectado.</p>
      </section>
    )
  }
  if (error) {
    return (
      <section className="equipo">
        <p className="equipo-error" role="alert">{error}</p>
        <button type="button" className="equipo-boton" onClick={cargar}>
          Reintentar
        </button>
      </section>
    )
  }
  if (!estado) return <PaginaEsqueleto />

  if (!estado.equipo) {
    return (
      <section className="equipo">
        <p className="equipo-vacio">Esta página es solo para el equipo de Citaly.</p>
        <Link className="equipo-boton" to="/perfil">
          Volver al perfil
        </Link>
      </section>
    )
  }

  const superadmin = estado.rol === 'superadmin'
  let cuerpo
  if (!estado.dosPasos) cuerpo = <ActivarCodigo onListo={cargar} />
  else if (!estado.verificado) cuerpo = <PedirCodigo onListo={setEstado} />
  else {
    const pestanas = [
      { id: 'revision', texto: 'Revisión', Icono: Store },
      ...(superadmin ? [{ id: 'equipo', texto: 'Equipo', Icono: Users }] : []),
      { id: 'registro', texto: 'Registro', Icono: ClipboardList },
    ]
    cuerpo = (
      <>
        <div className="equipo-estado">
          <span>
            <ShieldCheck size={16} aria-hidden="true" /> Abierto hasta las {hora(estado.verificadoHasta)}
          </span>
          <button
            type="button"
            className="equipo-enlace"
            onClick={async () => {
              await cerrarPanel().catch(() => {})
              cargar()
            }}
          >
            <LogOut size={15} aria-hidden="true" /> Cerrar el panel
          </button>
        </div>
        <div className="equipo-pestanas" role="tablist">
          {pestanas.map(({ id, texto, Icono }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={pestana === id}
              className={`equipo-pestana${pestana === id ? ' equipo-pestana--activa' : ''}`}
              onClick={() => setPestana(id)}
            >
              <Icono size={16} aria-hidden="true" /> {texto}
            </button>
          ))}
        </div>
        <div role="tabpanel">
          {pestana === 'revision' && <Revision llamar={llamar} />}
          {pestana === 'equipo' && superadmin && <GestionEquipo llamar={llamar} />}
          {pestana === 'registro' && <Registro llamar={llamar} superadmin={superadmin} />}
        </div>
        <NuevosRespaldo />
      </>
    )
  }

  return (
    <section className="equipo" aria-labelledby="equipo-titulo">
      <header className="equipo-cabecera">
        <h1 id="equipo-titulo">Panel del equipo</h1>
        <span className={`equipo-pastilla${superadmin ? ' equipo-pastilla--fuerte' : ''}`}>
          {superadmin ? 'Superadmin' : 'Agente'}
        </span>
      </header>
      {cuerpo}
    </section>
  )
}

export default Equipo
