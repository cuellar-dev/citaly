import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Armchair, ChevronLeft, ChevronRight, Clock, Link2, MessageCircle, Phone, Users, X } from 'lucide-react'
import VisorPlano, { LeyendaPlano } from '../../plano/VisorPlano.jsx'
import { CANCELADA, PENDIENTE, textoEstadoReserva, venceElPlazoDeMesa } from '../../utils/estadosCita.js'
import { aMinutos, horaAmPm, turnosDelDia } from '../../utils/fichaLocal.js'
import { reservaMesaDe } from '../../utils/mesas.js'
import { planoDeLocal } from '../../plano/local.js'
import { LIMITES, RASGOS, mesasDe, zonaDe } from '../../plano/modelo.js'
import {
  AVISO_PLAZO_MIN,
  aforoDe,
  casoDe,
  estadoAforo,
  mesasDeReserva,
  opcionesParaDueno,
  simularTurno,
} from '../../plano/reserva.js'
import './negocioMesas.css'

/* La sala del dueño de un local de mesas, turno a turno (desde el 01-12-2026).

     día (la tira de arriba, en Mi Negocio)
     ‹  11:00  ›          el turno que mira, con flechas
     el plano (o planos)  qué mesas están dadas a esa hora y cuáles libres;
                          tocar una dada enseña quién viene
     el aforo             cuántas personas hay y si se acerca al límite
     Esperan mesa         las reservas nuevas de ese turno: rechazar, o
                          aceptar y dar mesa (Citaly sugiere una; el dueño
                          puede tocar la que quiera, o varias para juntar)

   Dar la mesa NO tiene vuelta atrás: se pide confirmar dentro de la tarjeta. */

const NOMBRE_RASGO = new Map(RASGOS.map((r) => [r.id, r.nombre]))

const TEXTO_CASO = {
  justa: (n, mesa) => `Justo: ${mesa} es para ${n}.`,
  menos: (n, mesa, c) => `Les sobra sitio: ${mesa} es para ${c.normal} y van ${n}.`,
  mas: (n, mesa, c) => `Irán un poco apretados: ${mesa} es para ${c.normal} y van ${n} (aguanta hasta ${c.max}).`,
  bajo: (n, mesa, c) => `Van menos de lo que pide la mesa: ${mesa} es desde ${c.min} y van ${n}.`,
  juntas: (n, mesa) => `Mesas juntas para ${n}: ${mesa}.`,
}

function hhmm(minutos) {
  return `${String(Math.floor(minutos / 60) % 24).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`
}

function horaCorta(fecha) {
  return fecha.toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' })
}

function primerNombre(nombre) {
  return String(nombre || '').trim().split(/\s+/)[0] || 'el cliente'
}

function turnoInicial(turnos, citas, ahora, esHoy, intervalo) {
  /* Si hay reservas esperando mesa, se abre en la primera. */
  const esperando = citas
    .filter((c) => c.estadoReserva === PENDIENTE)
    .map((c) => aMinutos(c.horario))
    .sort((a, b) => a - b)
  const conEspera = turnos.find((t) => esperando.includes(t))
  if (conEspera != null) return conEspera
  if (esHoy) {
    const min = ahora.getHours() * 60 + ahora.getMinutes()
    const enCurso = turnos.find((t) => min >= t && min < t + intervalo)
    if (enCurso != null) return enCurso
    const siguiente = turnos.find((t) => t > min)
    if (siguiente != null) return siguiente
  }
  const conGente = turnos.find((t) => citas.some((c) => c.horario === hhmm(t) && c.estadoReserva !== CANCELADA))
  return conGente ?? turnos[0]
}

function SalaTurno({ local, citas, ahora, esHoy, esPasado = false, asignando, onAsignando, onAsignar, onRechazar }) {
  const intervalo = Number(local.intervaloMinutos) || 60
  const turnos = turnosDelDia(local.horarioApertura, local.horarioCierre, intervalo)
  const [elegido, setElegido] = useState(() => turnoInicial(turnos, citas, ahora, esHoy, intervalo))
  const [vista, setVista] = useState(null)
  const [elegidas, setElegidas] = useState([])
  const [seguro, setSeguro] = useState(false)
  const [piso, setPiso] = useState(null)
  const raizRef = useRef(null)

  const plano = planoDeLocal(local)
  const mesas = mesasDe(plano)
  const porId = new Map(mesas.map((m) => [m.id, m]))
  const aforo = aforoDe(reservaMesaDe(local))

  /* Abrir «dar mesa» (desde aquí o desde la lista de abajo): salta a su
     turno, propone la mesa que sugiere Citaly y sube hasta aquí. Se ajusta
     durante el render, no en un efecto (react.dev, «you might not need an effect»). */
  const citaAsignando = asignando ? citas.find((c) => c.id === asignando && c.estadoReserva === PENDIENTE) : null
  const [asignandoAntes, setAsignandoAntes] = useState(null)
  if (asignando !== asignandoAntes) {
    setAsignandoAntes(asignando)
    setVista(null)
    setSeguro(false)
    if (citaAsignando) {
      setElegido(aMinutos(citaAsignando.horario))
      const ocupadasCita = simularTurno(
        plano,
        citas.filter((c) => c.horario === citaAsignando.horario && c.estadoReserva !== CANCELADA),
      ).ocupadas
      const primera = opcionesParaDueno(plano, citaAsignando.personas, ocupadasCita, {
        preferencias: citaAsignando.preferencias ?? [],
      })[0]
      setElegidas(primera ? primera.ids : [])
      if (primera) setPiso(porId.get(primera.ids[0])?.piso ?? null)
    } else {
      setElegidas([])
    }
  }
  useEffect(() => {
    if (asignando) raizRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [asignando])

  const turno = turnos.includes(elegido) ? elegido : turnos[0]
  const turnoIndice = turnos.indexOf(turno)

  const delTurno = turno == null ? [] : citas.filter((c) => c.horario === hhmm(turno) && c.estadoReserva !== CANCELADA)
  const simulado = simularTurno(plano, delTurno)
  const porMesa = new Map(delTurno.flatMap((c) => mesasDeReserva(c).map((id) => [id, c])))
  const esperan = delTurno.filter((c) => c.estadoReserva === PENDIENTE && !mesasDeReserva(c).length)
  const estadoAf = estadoAforo(aforo, simulado.personas)
  const libresOnline = mesas.filter((m) => m.online && !simulado.ocupadas.has(m.id))

  /* La sugerencia de Citaly para la reserva que se está asignando. */
  const opciones = citaAsignando
    ? opcionesParaDueno(plano, citaAsignando.personas, simulado.ocupadas, { preferencias: citaAsignando.preferencias ?? [] })
    : []
  const sugerida = opciones[0] ?? null

  if (turno == null) return null

  const estados = new Map()
  const sugeridas = new Set(sugerida?.ids ?? [])
  for (const m of mesas) {
    if (simulado.ocupadas.has(m.id)) estados.set(m.id, 'reservada')
    else if (citaAsignando && sugeridas.has(m.id)) estados.set(m.id, 'opcion')
    else estados.set(m.id, m.online ? 'libre' : 'local')
  }

  const tocarMesa = (id) => {
    if (porMesa.has(id)) {
      setVista((v) => (v === id ? null : id))
      return
    }
    if (!citaAsignando) return
    setVista(null)
    setSeguro(false)
    setElegidas((lista) => {
      if (lista.includes(id)) return lista.filter((x) => x !== id)
      const mesa = porId.get(id)
      const mismoPiso = lista.filter((x) => porId.get(x)?.piso === mesa.piso)
      /* Juntar: hasta 4 mesas del mismo piso o parte. */
      return mismoPiso.length >= LIMITES.mesasPorJunta ? mismoPiso : [...mismoPiso, id]
    })
  }

  const moverTurno = (paso) => {
    const siguiente = turnos[turnoIndice + paso]
    if (siguiente == null) return
    setElegido(siguiente)
    setVista(null)
    if (citaAsignando) onAsignando(null)
  }

  /* Lo elegido: qué caso es y si cabe. */
  const nombres = elegidas.map((id) => porId.get(id)?.nombre).filter(Boolean).join(' + ')
  const capElegida = elegidas.reduce(
    (t, id) => {
      const m = porId.get(id)
      return m ? { min: Math.max(t.min, m.cap.min), normal: t.normal + m.cap.normal, max: t.max + (m.cap.max ?? m.cap.normal) } : t
    },
    { min: 0, normal: 0, max: 0 },
  )
  const caso = citaAsignando && elegidas.length ? casoDe(plano, citaAsignando.personas, elegidas) : null
  const noCaben = citaAsignando && elegidas.length > 0 && citaAsignando.personas > capElegida.max
  const capUna = elegidas.length === 1 ? porId.get(elegidas[0])?.cap : null
  const capCaso = capUna ? { ...capUna, max: capUna.max ?? capUna.normal } : capElegida
  const textoCaso =
    citaAsignando && elegidas.length && !noCaben
      ? (TEXTO_CASO[caso] ?? TEXTO_CASO.juntas)(citaAsignando.personas, nombres, capCaso)
      : null
  const conAforo = citaAsignando ? estadoAforo(aforo, simulado.personas) : null

  const leyenda = [
    { id: 'libre', texto: 'Libre' },
    { id: 'reservada', texto: 'Dada' },
    ...(citaAsignando ? [{ id: 'opcion', texto: 'Sugerida' }, { id: 'elegida', texto: 'La que das' }] : []),
    ...(mesas.some((m) => !m.online) ? [{ id: 'local', texto: 'Solo en el local' }] : []),
  ]

  const reservaVista = vista ? porMesa.get(vista) : null
  const ahoraMs = ahora.getTime()

  return (
    <section ref={raizRef} className="sala-turno negocio-citas-item" aria-label="La sala por turnos">
      <div className="sala-hora" role="group" aria-label="Turno que miras">
        <button type="button" className="sala-hora-flecha" onClick={() => moverTurno(-1)} disabled={turnoIndice <= 0} aria-label="Turno anterior">
          <ChevronLeft size={22} strokeWidth={2.4} aria-hidden="true" />
        </button>
        <div className="sala-hora-centro" aria-live="polite">
          <strong>{horaAmPm(turno)}</strong>
          <span>
            {delTurno.length} {delTurno.length === 1 ? 'reserva' : 'reservas'} · {simulado.personas} personas
            {esperan.length > 0 && <b> · {esperan.length} esperan mesa</b>}
          </span>
        </div>
        <button
          type="button"
          className="sala-hora-flecha"
          onClick={() => moverTurno(1)}
          disabled={turnoIndice >= turnos.length - 1}
          aria-label="Turno siguiente"
        >
          <ChevronRight size={22} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>

      <div className="sala-hora-puntos" aria-hidden="true">
        {turnos.map((t) => {
          const espera = citas.some((c) => c.horario === hhmm(t) && c.estadoReserva === PENDIENTE && !mesasDeReserva(c).length)
          return (
            <span
              key={t}
              className={`sala-hora-punto${t === turno ? ' sala-hora-punto--activo' : ''}${espera ? ' sala-hora-punto--espera' : ''}`}
            />
          )
        })}
      </div>

      {aforo && (
        <div className={`sala-aforo sala-aforo--${estadoAf.nivel}`}>
          <div className="sala-aforo-fila">
            <Users size={15} strokeWidth={2.3} aria-hidden="true" />
            <span>
              <strong>{simulado.personas}</strong> de {aforo.max} personas
              {aforo.seguro != null && <small> (lo cómodo: {aforo.seguro})</small>}
            </span>
          </div>
          <div className="sala-aforo-barra" aria-hidden="true">
            <span style={{ width: `${Math.min(100, (simulado.personas / aforo.max) * 100)}%` }} />
            {aforo.seguro != null && <i style={{ left: `${(aforo.seguro / aforo.max) * 100}%` }} />}
          </div>
          {estadoAf.nivel === 'cerca' && (
            <p className="sala-aviso">Estás cerca del límite: piensa bien antes de dar más mesas a esta hora.</p>
          )}
          {(estadoAf.nivel === 'lleno' || estadoAf.nivel === 'pasado') && (
            <p className="sala-aviso">A esta hora ya llegaste a tu aforo. Por Citaly no entran más reservas.</p>
          )}
          {estadoAf.nivel !== 'lleno' && estadoAf.nivel !== 'pasado' && libresOnline.length === 0 && (
            <p className="sala-aviso sala-aviso--info">
              Te quedan {estadoAf.quedan} plazas de aforo, pero ninguna mesa libre. Por eso a esta hora ya no entran
              reservas: no las podrías sentar.
            </p>
          )}
        </div>
      )}

      <VisorPlano
        plano={plano}
        estados={estados}
        elegidas={citaAsignando ? elegidas : vista ? mesasDeReserva(reservaVista) : []}
        unir={citaAsignando ? elegidas.length > 1 : (reservaVista && mesasDeReserva(reservaVista).length > 1) || false}
        onMesa={tocarMesa}
        tocarTodas
        piso={piso ?? undefined}
        onPiso={setPiso}
        titulo={`Tu sala a las ${horaAmPm(turno)}`}
      >
        <LeyendaPlano items={leyenda} sillas={false} />
      </VisorPlano>

      {reservaVista && !citaAsignando && (
        <div className="sala-cuadrito" role="status">
          <button type="button" className="sala-cuadrito-cerrar" onClick={() => setVista(null)} aria-label="Cerrar">
            <X size={16} strokeWidth={2.4} aria-hidden="true" />
          </button>
          <p className="sala-cuadrito-mesa">
            {mesasDeReserva(reservaVista)
              .map((id) => porId.get(id)?.nombre)
              .filter(Boolean)
              .join(' + ')}
          </p>
          <p className="sala-cuadrito-quien">{reservaVista.cliente || 'Cliente'}</p>
          <p className="sala-cuadrito-linea">
            {reservaVista.personas} {reservaVista.personas === 1 ? 'persona' : 'personas'} · {textoEstadoReserva(reservaVista.estadoReserva, { dueno: true })}
            {reservaVista.express ? ' · llegó sin reserva' : ''}
          </p>
          {reservaVista.notas && <p className="sala-cuadrito-nota">«{reservaVista.notas}»</p>}
          {reservaVista.telefono && (
            <div className="sala-cuadrito-contacto">
              <a href={`tel:+${String(reservaVista.telefono).replace(/\D/g, '')}`}>
                <Phone size={13} strokeWidth={2.3} aria-hidden="true" />
                Llamar
              </a>
              <a href={`https://wa.me/${String(reservaVista.telefono).replace(/\D/g, '')}`} target="_blank" rel="noreferrer">
                <MessageCircle size={13} strokeWidth={2.3} aria-hidden="true" />
                WhatsApp
              </a>
            </div>
          )}
        </div>
      )}

      {citaAsignando && (
        <div className="sala-dar" role="region" aria-label={`Dar mesa a ${citaAsignando.cliente}`}>
          <header className="sala-dar-cabeza">
            <div>
              <p className="sala-dar-titulo">Mesa para {primerNombre(citaAsignando.cliente)}</p>
              <p className="sala-dar-sub">
                {citaAsignando.personas} {citaAsignando.personas === 1 ? 'persona' : 'personas'} · {horaAmPm(turno)}
              </p>
            </div>
            <button type="button" className="sala-dar-cerrar" onClick={() => onAsignando(null)} aria-label="Dejarlo para luego">
              <X size={18} strokeWidth={2.4} aria-hidden="true" />
            </button>
          </header>

          {(citaAsignando.preferencias?.length > 0 || citaAsignando.notas) && (
            <ul className="sala-dar-gustos" aria-label="Lo que pidió">
              {(citaAsignando.preferencias ?? []).map((p) => (
                <li key={p}>{NOMBRE_RASGO.get(p) ?? p}</li>
              ))}
              {citaAsignando.notas && <li className="sala-dar-gustos-nota">«{citaAsignando.notas}»</li>}
            </ul>
          )}

          <p className="sala-dar-pista">
            {sugerida
              ? `Te sugerimos ${sugerida.ids.map((id) => porId.get(id)?.nombre).join(' + ')}. Toca otra en el plano si prefieres; para juntar, toca varias.`
              : 'No hay una mesa libre que le sirva sola. Toca varias en el plano para juntarlas, o recházala.'}
          </p>

          {elegidas.length > 0 && (
            <div className={`sala-dar-eleccion${noCaben ? ' sala-dar-eleccion--mal' : ''}`}>
              {elegidas.length > 1 ? <Link2 size={16} strokeWidth={2.3} aria-hidden="true" /> : <Armchair size={16} strokeWidth={2.3} aria-hidden="true" />}
              <div>
                <strong>{nombres}</strong>
                {elegidas[0] && zonaDe(plano, porId.get(elegidas[0])) && <small> · {zonaDe(plano, porId.get(elegidas[0]))}</small>}
                <p>
                  {noCaben
                    ? `No caben: entre todas, como mucho ${capElegida.max} personas y van ${citaAsignando.personas}.`
                    : textoCaso}
                </p>
              </div>
            </div>
          )}

          {conAforo && (conAforo.nivel === 'cerca' || conAforo.nivel === 'lleno' || conAforo.nivel === 'pasado') && (
            <p className="sala-aviso">
              <AlertTriangle size={14} strokeWidth={2.4} aria-hidden="true" /> Con esta reserva hay {simulado.personas} personas a esta
              hora{aforo ? ` y tu límite es ${aforo.max}` : ''}. Piénsalo bien.
            </p>
          )}

          {!seguro ? (
            <div className="sala-dar-botones">
              <button type="button" className="sala-dar-boton sala-dar-boton--no" onClick={() => onRechazar(citaAsignando)}>
                Rechazar
              </button>
              <button
                type="button"
                className="sala-dar-boton sala-dar-boton--si"
                disabled={!elegidas.length || noCaben}
                onClick={() => setSeguro(true)}
              >
                {elegidas.length ? `Dar ${nombres}` : 'Elige una mesa'}
              </button>
            </div>
          ) : (
            <div className="sala-dar-seguro" role="alertdialog" aria-label="Confirmar la mesa">
              <p>
                <strong>No tiene vuelta atrás.</strong> {primerNombre(citaAsignando.cliente)} recibe al momento que {nombres}{' '}
                {elegidas.length > 1 ? 'son suyas' : 'es suya'} y ya no se podrá cambiar.
              </p>
              <div className="sala-dar-botones">
                <button type="button" className="sala-dar-boton sala-dar-boton--no" onClick={() => setSeguro(false)}>
                  Volver
                </button>
                <button
                  type="button"
                  className="sala-dar-boton sala-dar-boton--si"
                  onClick={() => {
                    onAsignar(citaAsignando, elegidas)
                    setSeguro(false)
                  }}
                >
                  Sí, dar la mesa
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {esperan.length > 0 && (
        <div className="sala-esperan">
          <p className="sala-esperan-titulo">Esperan mesa a las {horaAmPm(turno)}</p>
          <ul>
            {esperan.map((c) => {
              const vence = venceElPlazoDeMesa(c)
              const falta = vence ? Math.round((vence.getTime() - ahoraMs) / 60000) : null
              const urgente = falta != null && falta <= AVISO_PLAZO_MIN
              const sinSitio = simulado.sinSitio.includes(c)
              return (
                <li key={c.id} className={`sala-espera${c.id === asignando ? ' sala-espera--activa' : ''}${urgente ? ' sala-espera--urgente' : ''}`}>
                  <div className="sala-espera-textos">
                    <strong>{c.cliente || 'Cliente'}</strong>
                    <span>
                      {c.personas} {c.personas === 1 ? 'persona' : 'personas'}
                      {c.preferencias?.length ? ` · ${c.preferencias.map((p) => NOMBRE_RASGO.get(p) ?? p).join(', ')}` : ''}
                      {c.notas ? ` · «${c.notas}»` : ''}
                    </span>
                    {vence && (
                      <span className="sala-espera-plazo">
                        <Clock size={12} strokeWidth={2.4} aria-hidden="true" />
                        {falta != null && falta <= 0
                          ? 'Se acabó el plazo'
                          : urgente
                            ? `¡Quedan ${falta} min para darle mesa!`
                            : `Tienes hasta las ${horaCorta(vence)}`}
                      </span>
                    )}
                    {sinSitio && <span className="sala-espera-sinsitio">Ninguna mesa libre le sirve sola: júntale varias.</span>}
                  </div>
                  {!esPasado && c.id !== asignando && (
                    <div className="sala-espera-botones">
                      <button type="button" className="sala-dar-boton sala-dar-boton--no" onClick={() => onRechazar(c)} aria-label={`Rechazar a ${c.cliente}`}>
                        <X size={16} strokeWidth={2.5} aria-hidden="true" />
                      </button>
                      <button type="button" className="sala-dar-boton sala-dar-boton--si" onClick={() => onAsignando(c.id)}>
                        Aceptar y dar mesa
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}

export default SalaTurno
