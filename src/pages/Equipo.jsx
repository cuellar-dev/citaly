import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Check, ClipboardList, Copy, KeyRound, Lock, LogOut, RotateCcw, ShieldCheck, Store, UserPlus, Users } from 'lucide-react'
import { PaginaEsqueleto } from '../components/Esqueletos/Esqueletos.jsx'
import FichaRevision from '../components/Equipo/FichaRevision.jsx'
import { getProvincia } from '../data/cuba.js'
import { hayApi } from '../services/api.js'
import {
  ETIQUETAS_ACCION,
  cambiarRol,
  cerrarPanel,
  colaRevision,
  confirmarActivacion,
  empezarActivacion,
  estadoEquipo,
  leerAuditoria,
  listarEquipo,
  nuevosCodigosRespaldo,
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

function TarjetaRevision({ local, onAbrir }) {
  const tipo = local.tipo === 'mesa' ? 'Mesas' : local.tipo === 'suscripcion' ? 'Mensual' : 'Citas'
  return (
    <li>
      <button type="button" className="equipo-tarjeta equipo-tarjeta--boton" onClick={() => onAbrir(local.id)}>
        {local.portada ? (
          <img className="equipo-tarjeta-portada" src={local.portada} alt="" loading="lazy" />
        ) : (
          <span className="equipo-tarjeta-portada equipo-tarjeta-portada--vacia" aria-hidden="true">
            <Store size={22} />
          </span>
        )}
        <span className="equipo-tarjeta-cuerpo">
          <span className="equipo-tarjeta-cabeza">
            <span className="equipo-tarjeta-nombre">{local.nombre}</span>
            <span className="equipo-pastilla">{tipo}</span>
          </span>
          <span className="equipo-tarjeta-datos">
            {[local.categoria_nombre, getProvincia(local.provincia)?.nombre ?? local.provincia].filter(Boolean).join(' · ')}
          </span>
          <span className="equipo-tarjeta-datos">
            {local.dueno_nombre ?? '—'} · enviado {fechaHora(local.actualizado_en ?? local.creado_en)}
          </span>
          {(local.veces_rechazado > 0 || local.es_mio) && (
            <span className="equipo-tarjeta-marcas">
              {local.veces_rechazado > 0 && (
                <span className="equipo-pastilla equipo-pastilla--aviso">
                  Reenviado · {local.veces_rechazado === 1 ? '1 vez con cambios' : `${local.veces_rechazado} veces con cambios`}
                </span>
              )}
              {local.es_mio && <span className="equipo-pastilla">Tuyo</span>}
            </span>
          )}
        </span>
      </button>
    </li>
  )
}

function Revision({ llamar }) {
  const [locales, setLocales] = useState(null)
  const [error, setError] = useState('')
  const [abierto, setAbierto] = useState(null)

  useEffect(() => {
    let vivo = true
    llamar(colaRevision)
      .then((l) => vivo && setLocales(l ?? []))
      .catch((err) => vivo && setError(err?.message || 'No pudimos cargar la cola.'))
    return () => {
      vivo = false
    }
  }, [llamar])

  if (abierto) {
    return (
      <FichaRevision
        key={abierto}
        localId={abierto}
        llamar={llamar}
        onVolver={() => setAbierto(null)}
        onHecho={(id) => {
          setLocales((ls) => (ls ?? []).filter((x) => x.id !== id))
          setAbierto(null)
          window.scrollTo({ top: 0 })
        }}
      />
    )
  }
  if (error) return <p className="equipo-error" role="alert">{error}</p>
  if (!locales) return <p className="equipo-nota" role="status">Cargando la cola…</p>
  if (!locales.length) return <p className="equipo-vacio">No hay locales esperando revisión. Todo al día.</p>
  return (
    <div className="equipo-seccion">
      <p className="equipo-nota">
        {locales.length} {locales.length === 1 ? 'local espera' : 'locales esperan'} revisión, del más antiguo al más nuevo.
        Ábrelo para ver todo lo que envió.
      </p>
      <ul className="equipo-lista">
        {locales.map((l) => (
          <TarjetaRevision
            key={l.id}
            local={l}
            onAbrir={(id) => {
              setAbierto(id)
              window.scrollTo({ top: 0 })
            }}
          />
        ))}
      </ul>
    </div>
  )
}

/* ---------- Panel: el equipo (superadmin) ---------- */

function GestionEquipo({ llamar }) {
  const [miembros, setMiembros] = useState(null)
  const [correo, setCorreo] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  /* { id, que: 'resetear' | 'quitar' }: la tarjeta que pide confirmar. */
  const [confirmando, setConfirmando] = useState(null)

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
              {m.rol === 'agente' &&
                (confirmando?.id === m.id ? (
                  /* Confirmación dentro de la tarjeta: window.confirm no sale en
                     algunos navegadores de apps ni en la app instalada. */
                  <div className="equipo-confirmar" role="group" aria-label="Confirmar">
                    <p>
                      {confirmando.que === 'resetear'
                        ? `¿Resetear el código de ${m.email}? Se cierran sus sesiones en todos sus dispositivos y, al volver a entrar, tendrá que activar el código otra vez con un QR nuevo. Sigue siendo agente.`
                        : `¿Quitar a ${m.email} del equipo? Deja de ver el panel al momento. Su cuenta sigue igual, como cliente o dueño.`}
                    </p>
                    <div className="equipo-acciones">
                      <button type="button" className="equipo-boton equipo-boton--suave" onClick={() => setConfirmando(null)} disabled={enviando}>
                        No, volver
                      </button>
                      <button
                        type="button"
                        className="equipo-boton equipo-boton--peligro"
                        disabled={enviando}
                        onClick={() =>
                          accion(
                            () => (confirmando.que === 'resetear' ? resetearCodigo(m.id) : cambiarRol(m.email, 'cliente')),
                            confirmando.que === 'resetear'
                              ? `Código de ${m.email} reseteado. Al entrar activará uno nuevo.`
                              : `${m.email} ya no es del equipo.`,
                          ).then(() => setConfirmando(null))
                        }
                      >
                        {enviando ? 'Un momento…' : confirmando.que === 'resetear' ? 'Sí, resetear' : 'Sí, quitar'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="equipo-acciones">
                    {m.dos_pasos && (
                      <button
                        type="button"
                        className="equipo-boton equipo-boton--suave"
                        disabled={enviando}
                        onClick={() => setConfirmando({ id: m.id, que: 'resetear' })}
                      >
                        <RotateCcw size={16} aria-hidden="true" /> Resetear código
                      </button>
                    )}
                    <button
                      type="button"
                      className="equipo-boton equipo-boton--peligro"
                      disabled={enviando}
                      onClick={() => setConfirmando({ id: m.id, que: 'quitar' })}
                    >
                      Quitar del equipo
                    </button>
                  </div>
                ))}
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
