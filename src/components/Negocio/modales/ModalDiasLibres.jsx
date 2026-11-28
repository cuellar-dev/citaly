import { useEffect, useState } from 'react'
import { addDays, format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { CalendarOff, Trash2 } from 'lucide-react'
import { Seccion } from './piezas.jsx'

/* «Días libres»: cerrar un festivo, una tarde o unas vacaciones sin tocar el
   horario de la semana. Con backend se guarda en el servidor (bloqueos del
   local: nadie puede reservar esos turnos y salen ocupados al reservar). En
   la demo, en la ficha de este navegador.

   `api` = { cargar(), cerrar(datos), abrir(grupo) }, todas async. */

const MOTIVOS = ['Festivo', 'Vacaciones', 'Enfermedad', 'Reformas']

const fechaBonita = (iso) => format(parseISO(iso), "EEE d 'de' MMM", { locale: es })

function textoBloqueo(b) {
  const dias = b.desde === b.hasta ? fechaBonita(b.desde) : `Del ${fechaBonita(b.desde)} al ${fechaBonita(b.hasta)}`
  const tramo = b.hora_inicio ? ` · de ${b.hora_inicio} a ${b.hora_fin}` : ' · todo el día'
  return `${dias}${tramo}`
}

export default function ModalDiasLibres({ api, ahora = new Date() }) {
  const hoy = format(ahora, 'yyyy-MM-dd')
  const [lista, setLista] = useState(null)
  const [error, setError] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [desde, setDesde] = useState(format(addDays(ahora, 1), 'yyyy-MM-dd'))
  const [hasta, setHasta] = useState('')
  const [tramo, setTramo] = useState(false)
  const [horaInicio, setHoraInicio] = useState('12:00')
  const [horaFin, setHoraFin] = useState('14:00')
  const [motivo, setMotivo] = useState('Festivo')

  const recargar = () =>
    api
      .cargar()
      .then((l) => setLista(Array.isArray(l) ? l : []))
      .catch((e) => setError(e?.message || 'No se pudieron traer tus días libres.'))

  useEffect(() => {
    recargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const problema = !desde
    ? 'Elige el día.'
    : desde < hoy
      ? 'Ese día ya pasó.'
      : hasta && hasta < desde
        ? 'El último día va después del primero.'
        : tramo && !(horaFin > horaInicio)
          ? 'La hora de fin va después de la de inicio.'
          : null

  const cerrar = async (e) => {
    e.preventDefault()
    if (problema || enviando) return
    setEnviando(true)
    setError(null)
    try {
      const r = await api.cerrar({
        desde,
        hasta: hasta || desde,
        horaInicio: tramo ? horaInicio : null,
        horaFin: tramo ? horaFin : null,
        motivo,
      })
      const afectadas = r?.reservasAfectadas ?? 0
      setAviso(
        afectadas
          ? `Cerrado. Ojo: ${afectadas} ${afectadas === 1 ? 'reserva cae' : 'reservas caen'} dentro; avísales o cancélalas en la agenda.`
          : 'Cerrado. Nadie podrá reservar esos turnos.',
      )
      setHasta('')
      await recargar()
    } catch (err) {
      setError(err?.message || 'No se pudo cerrar.')
    } finally {
      setEnviando(false)
    }
  }

  const abrir = async (grupo) => {
    setError(null)
    try {
      await api.abrir(grupo)
      setAviso('Abierto de nuevo.')
      await recargar()
    } catch (err) {
      setError(err?.message || 'No se pudo abrir.')
    }
  }

  return (
    <form className="modal-negocio-stack" onSubmit={cerrar} noValidate>
      <p className="modal-negocio-lead" data-entra>
        Cierra un día, una tarde o unas vacaciones sin cambiar tu horario. Esos turnos salen ocupados y nadie los
        puede reservar. Las reservas que ya tenías siguen en pie.
      </p>

      <Seccion titulo="Qué días">
        <label className="modal-negocio-campo">
          <span>Desde</span>
          <input type="date" className="modal-negocio-input" min={hoy} value={desde} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label className="modal-negocio-campo">
          <span>Hasta (opcional)</span>
          <input type="date" className="modal-negocio-input" min={desde || hoy} value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </label>
        <div className="modal-negocio-opciones" role="group" aria-label="Todo el día o un tramo">
          <button type="button" className="modal-negocio-chip" aria-pressed={!tramo} onClick={() => setTramo(false)}>
            Todo el día
          </button>
          <button type="button" className="modal-negocio-chip" aria-pressed={tramo} onClick={() => setTramo(true)}>
            Solo unas horas
          </button>
        </div>
        {tramo && (
          <div className="modal-libres-horas">
            <label className="modal-negocio-campo">
              <span>De</span>
              <input type="time" step="300" className="modal-negocio-input" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} />
            </label>
            <label className="modal-negocio-campo">
              <span>A</span>
              <input type="time" step="300" className="modal-negocio-input" value={horaFin} onChange={(e) => setHoraFin(e.target.value)} />
            </label>
          </div>
        )}
      </Seccion>

      <Seccion titulo="Motivo">
        <div className="modal-negocio-opciones" role="group" aria-label="Motivo">
          {MOTIVOS.map((m) => (
            <button key={m} type="button" className="modal-negocio-chip" aria-pressed={motivo === m} onClick={() => setMotivo(m)}>
              {m}
            </button>
          ))}
        </div>
      </Seccion>

      {(error || aviso) && (
        <p className={`modal-libres-aviso${error ? ' modal-libres-aviso--error' : ''}`} role="status" data-entra>
          {error || aviso}
        </p>
      )}

      <button type="submit" className="modal-negocio-accion-principal" disabled={Boolean(problema) || enviando} data-entra>
        {enviando ? 'Cerrando…' : problema || 'Cerrar esos días'}
      </button>

      <Seccion titulo="Ya cerrados" extra={lista ? `${lista.length}` : '…'}>
        {lista && lista.length === 0 && <p className="modal-libres-vacio">No tienes ningún día libre por delante.</p>}
        <ul className="modal-libres-lista">
          {(lista ?? []).map((b) => (
            <li key={b.grupo} className="modal-libres-fila">
              <CalendarOff size={16} strokeWidth={2} aria-hidden="true" />
              <span className="modal-libres-texto">
                {textoBloqueo(b)}
                {b.motivo && <small>{b.motivo}</small>}
              </span>
              <button type="button" className="modal-libres-abrir" onClick={() => abrir(b.grupo)} aria-label={`Abrir ${textoBloqueo(b)}`}>
                <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                Abrir
              </button>
            </li>
          ))}
        </ul>
      </Seccion>
    </form>
  )
}
