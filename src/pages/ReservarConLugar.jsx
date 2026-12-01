import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { format, parse } from 'date-fns'
import { es } from 'date-fns/locale'
import { CalendarDays, Heart, Users } from 'lucide-react'
import IconoWhatsApp from '../components/IconoWhatsApp/IconoWhatsApp.jsx'
import { hayApi } from '../services/api.js'
import { mesasOcupadasApi, reservarMesaApi } from '../services/reservasApi.js'
import { useLocal } from '../hooks/useLocal.js'
import { PaginaEsqueleto } from '../components/Esqueletos/Esqueletos.jsx'
import { cobroDeMesa, reservaMesaDe } from '../utils/mesas.js'
import { useCitas } from '../hooks/useCitas.js'
import { useReserva } from '../hooks/useReserva.js'
import ReservaShell, { BarraConfirmar, BloqueReserva, ResumenReserva } from '../components/Reserva/ReservaShell.jsx'
import PasoFechaHora from '../components/Reserva/PasoFechaHora.jsx'
import TalyMomento from '../components/Taly/TalyMomento.jsx'
import { planoDeLocal } from '../plano/local.js'
import { RASGOS, mesasDe, zonaDe } from '../plano/modelo.js'
import { ANTELACION_MESA_MIN, aforoDe, asignarSolo, cabeGrupo, maxPersonas } from '../plano/reserva.js'
import { reservasMesaDemo } from '../data/reservasMesaDemo.js'
import { CANCELADA, PENDIENTE, POR_TI } from '../utils/estadosCita.js'
import { generarHorarios } from '../utils/reservaHorarios.js'
import '../components/Reserva/reserva.css'

/* Reservar mesa (desde el 01-12-2026). Orden: cuántos van → día y hora →
   (si quiere) qué le gusta y si celebra algo.

   El cliente ya NO elige mesa: la da el local al aceptar (o Citaly sola, si
   el dueño lo activó). Lo que sí hacemos es no dejar reservar lo que luego no
   se puede sentar: una hora sale apagada si pasa del aforo del local o si no
   queda mesa (ni mesas juntas) para el grupo, contando las reservas que aún
   esperan mesa (plano/reserva.js, cabeGrupo). Y con menos de 2 h no se puede:
   el local necesita ese margen para dar la mesa. */

function formatearPrecio(precio) {
  return precio === 0 ? 'GRATIS' : `${precio} CUP`
}

const TOPE_BOTONES = 20
const OCASIONES = ['Cumpleaños', 'Aniversario', 'Cita', 'Comida de trabajo', 'Celebración']
/* Lo que el cliente puede pedir de su mesa: solo los rasgos que tiene alguna
   mesa del local (no se ofrece «al aire libre» si no hay terraza). */
const PREFERIBLES = ['ventana', 'exterior', 'vista', 'accesible', 'ninos', 'privado', 'enchufe']
const NOMBRE_RASGO = new Map(RASGOS.map((r) => [r.id, r.nombre]))
const MAX_NOTA = 140

function ReservarConLugar() {
  const { id } = useParams()
  /* Con backend la ficha se pide fresca: trae el plano que guardó el dueño. */
  const { local, fresco } = useLocal(id)
  const navigate = useNavigate()
  const { citas, agregarCita } = useCitas()
  const [ocupadasApi, setOcupadasApi] = useState([])
  const [enviando, setEnviando] = useState(false)
  const [errorEnvio, setErrorEnvio] = useState(null)
  const [vuelta, setVuelta] = useState(0)
  useEffect(() => {
    if (!hayApi) return undefined
    let vivo = true
    mesasOcupadasApi(id)
      .then((lista) => {
        if (vivo) setOcupadasApi(lista)
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [id, vuelta])

  const plano = useMemo(() => (local ? planoDeLocal(local) : null), [local])
  const ajustes = useMemo(() => reservaMesaDe(local), [local])
  const aforo = aforoDe(ajustes)

  /* Cómo va cada turno del local. Con backend, lo que dice el servidor (sin
     datos de nadie: GET /api/local/:id/mesas-ocupadas). Sin backend, las de
     demo más las del propio usuario. */
  const reservasLocal = useMemo(() => {
    if (!local?.lugar) return []
    if (hayApi) return ocupadasApi
    const propias = citas.filter((c) => c.localId === id)
    return [...reservasMesaDemo(local), ...propias]
  }, [local, citas, id, ocupadasApi])

  const delTurno = useCallback(
    (dia, hora) => reservasLocal.filter((r) => r.fecha === dia && r.horario === hora && r.estadoReserva !== CANCELADA),
    [reservasLocal],
  )

  const [personas, setPersonas] = useState(null)
  const [preferencias, setPreferencias] = useState([])
  const [ocasion, setOcasion] = useState(null)
  const [nota, setNota] = useState('')
  const [hecha, setHecha] = useState(null)
  const refPersonas = useRef(null)
  const refFecha = useRef(null)
  const refGusto = useRef(null)

  /* Horas en las que no cabe el grupo (aforo o mesas): la agenda las apaga. */
  const completasDe = useCallback(
    (fecha) => {
      if (!personas || !plano) return []
      const dia = format(fecha, 'yyyy-MM-dd')
      const horas = generarHorarios(local.horarioApertura, local.horarioCierre, local.intervaloMinutos)
      return horas.filter((h) => !cabeGrupo(plano, delTurno(dia, h), personas, aforo).cabe)
    },
    [personas, plano, local, delTurno, aforo],
  )

  /* Todos los hooks antes de cualquier return: useReserva aguanta local nulo. */
  const reserva = useReserva(local, citas, { completasDe, antelacionMinutos: ANTELACION_MESA_MIN })

  if (local && !local.lugar) {
    return <Navigate to={`/local/${id}/reservar-cita`} replace />
  }

  if (!local && !fresco) {
    return (
      <section className="reserva reserva--centrada" aria-busy="true">
        <PaginaEsqueleto />
      </section>
    )
  }

  if (!local) {
    return (
      <section className="reserva reserva--centrada">
        <TalyMomento
          escena="loader"
          pose="busca"
          titulo="No encontramos ese local"
          texto={`No existe un local con el id “${id}”. Revisa el enlace e inténtalo de nuevo.`}
          accion="Volver a Descubre"
          onAccion={() => navigate('/')}
        />
      </section>
    )
  }

  if (hecha) {
    return (
      <section className="reserva reserva--centrada">
        <TalyMomento
          escena="confirmacion"
          titulo={hecha.conMesa ? '¡Tu mesa te espera!' : '¡Reserva enviada!'}
          texto={
            hecha.conMesa
              ? `${local.localName} ya te tiene mesa. Entra en Mis citas para verla: dónde está, cómo es y cómo llegar a ella.`
              : `Ahora ${local.localName} te prepara una mesa a tu medida. Te avisamos en cuanto te la den (como muy tarde, 1 hora antes).`
          }
          accion={hecha.conMesa ? 'Ver mi mesa' : 'Ver mis citas'}
          onAccion={() => navigate('/citas')}
          accionSecundaria="Seguir explorando"
          onAccionSecundaria={() => navigate(`/local/${id}`)}
        />
      </section>
    )
  }

  const tope = maxPersonas(plano)
  const configurado = Boolean(local.reservaMesa)
  const mesas = mesasDe(plano)
  const rasgosDelLocal = PREFERIBLES.filter((r) => mesas.some((m) => m.online && m.rasgos?.includes(r)))
  const hayHora = Boolean(reserva.horario)

  function elegirPersonas(n) {
    setPersonas(n)
  }
  const alternarPreferencia = (r) =>
    setPreferencias((lista) => (lista.includes(r) ? lista.filter((x) => x !== r) : [...lista, r]))

  // ---- pasos -------------------------------------------------------------

  const hechos = { personas: personas != null, fecha: hayHora }
  const pasos = [
    { id: 'personas', label: 'Personas', completo: hechos.personas },
    { id: 'fecha', label: 'Día y hora', completo: hechos.fecha },
    { id: 'gusto', label: 'A tu gusto', completo: hechos.personas && hechos.fecha },
  ]
  const pasoActivo = pasos.findIndex((p) => !p.completo)
  const todoListo = hechos.personas && hechos.fecha

  const mensaje = !hechos.personas
    ? 'Dinos cuántos van'
    : !hechos.fecha
      ? 'Escoge el día y la hora'
      : 'Listo. Si quieres, dinos qué te gusta'

  const falta = !hechos.personas ? 'Falta decir cuántos van' : !hechos.fecha ? 'Falta elegir la hora' : null

  const resumenGuia = []
  if (personas) resumenGuia.push(`${personas} ${personas === 1 ? 'persona' : 'personas'}`)
  if (reserva.horario && reserva.fecha) {
    resumenGuia.push(`${format(reserva.fecha, 'EEE d', { locale: es })} · ${reserva.horario}`)
  }

  const anclas = { personas: refPersonas, fecha: refFecha, gusto: refGusto }
  const irAPaso = (idPaso) => anclas[idPaso]?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const cobro = cobroDeMesa(local, mesas.find((m) => m.online))
  const consumo = cobro.precio === 0 && cobro.consumoMinimo ? `${cobro.consumoMinimo} CUP a consumir` : null
  const notaCliente = [ocasion, nota.trim()].filter(Boolean).join(' · ').slice(0, 300) || null

  async function confirmar() {
    if (!todoListo || enviando) return
    const fecha = format(reserva.fecha, 'yyyy-MM-dd')
    if (hayApi) {
      if (!fresco) {
        setErrorEnvio('Un segundo: estamos trayendo el plano del local.')
        return
      }
      setEnviando(true)
      setErrorEnvio(null)
      try {
        const creada = await reservarMesaApi({ localId: id, fecha, horario: reserva.horario, personas, preferencias, notas: notaCliente })
        setHecha({ conMesa: Array.isArray(creada?.mesas) && creada.mesas.length > 0 })
      } catch (error) {
        /* Se llenó mientras mirabas: se vuelve a pedir cómo va cada turno. */
        if (error?.status === 409) setVuelta((v) => v + 1)
        setErrorEnvio(error?.message || 'No se pudo guardar la reserva. Prueba otra vez.')
      } finally {
        setEnviando(false)
      }
      return
    }

    /* Sin backend: si el local asigna solo y el caso lo permite, la mesa
       sale ya dada (lo mismo que hace el servidor). */
    const auto = local.aceptarSolo
      ? asignarSolo(plano, delTurno(fecha, reserva.horario), personas, { reservaMesa: ajustes, preferencias })
      : null
    const porId = new Map(mesas.map((m) => [m.id, m]))
    const dadas = auto ? auto.mesaIds.map((x) => porId.get(x)) : []
    agregarCita({
      id: crypto.randomUUID(),
      esLugar: true,
      localId: id,
      localNombre: local.localName,
      fecha,
      horario: reserva.horario,
      mesa: auto
        ? {
            id: dadas[0].id,
            ids: dadas.length > 1 ? dadas.map((m) => m.id) : undefined,
            codigo: dadas.map((m) => m.nombre).join(' + '),
            capacidad: dadas.reduce((t, m) => t + m.cap.normal, 0),
            ubicacion: zonaDe(plano, dadas[0]) || dadas[0].nota || null,
          }
        : null,
      mesaDadaEn: auto ? new Date().toISOString() : undefined,
      precioReserva: cobro.precio,
      consumoMinimo: cobro.consumoMinimo || null,
      personas,
      preferencias,
      notas: notaCliente,
      estadoReserva: auto ? POR_TI : PENDIENTE,
      creadaEn: new Date().toISOString(),
    })
    setHecha({ conMesa: Boolean(auto) })
  }

  const fechaTexto =
    reserva.fecha && reserva.horario
      ? `${format(reserva.fecha, "EEE d 'de' MMM", { locale: es })}, ${format(
          parse(reserva.horario, 'HH:mm', reserva.fecha),
          'h:mm a',
          { locale: es },
        )}`
      : reserva.fecha
        ? format(reserva.fecha, "EEE d 'de' MMM", { locale: es })
        : null

  const botones = Math.min(tope, TOPE_BOTONES)
  const whatsapp = local.whatsapp ? `https://wa.me/${String(local.whatsapp).replace(/\D/g, '')}` : null

  return (
    <ReservaShell
      volverA={`/local/${id}`}
      volverTexto={local.localName}
      titulo="Reservar mesa"
      subtitulo={`Dinos cuántos van y cuándo. ${local.localName} te prepara la mesa.`}
      guia={{
        pasos,
        pasoActual: todoListo ? pasos.length : pasoActivo,
        mensaje,
        resumen: resumenGuia,
        pegada: reserva.guiaPegada,
        onPasoClick: irAPaso,
      }}
      barra={
        <BarraConfirmar
          etiqueta="Reserva"
          valor={formatearPrecio(cobro.precio)}
          nota={consumo}
          texto="Pedir mesa"
          falta={enviando ? 'Enviando tu reserva…' : falta}
          aviso={errorEnvio}
          onConfirmar={confirmar}
        />
      }
    >
      <BloqueReserva
        anclaRef={refPersonas}
        numero={1}
        icono={Users}
        titulo="¿Cuántos van?"
        descripcion={`De 1 a ${tope} personas.`}
        hecho={hechos.personas}
        activo={pasoActivo === 0}
      >
        <div className="reserva-personas" role="group" aria-label="Cantidad de personas">
          {Array.from({ length: botones }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              className={`reserva-persona${personas === n ? ' reserva-persona--activa' : ''}`}
              aria-pressed={personas === n}
              onClick={() => elegirPersonas(n)}
            >
              {n}
            </button>
          ))}
        </div>
        {whatsapp && (
          <p className="reserva-nota-grupo">
            ¿Sois más de {botones}?{' '}
            <a href={whatsapp} target="_blank" rel="noopener noreferrer">
              <IconoWhatsApp size={14} /> Escríbeles
            </a>
          </p>
        )}
      </BloqueReserva>

      <BloqueReserva
        anclaRef={refFecha}
        numero={2}
        icono={CalendarDays}
        titulo="Día y hora"
        descripcion={
          personas
            ? 'Las horas apagadas ya están llenas para tu grupo o son muy pronto: el local necesita 2 horas para prepararte la mesa.'
            : 'Solo te mostramos los días en que abren y con hueco libre.'
        }
        hecho={hechos.fecha}
        activo={pasoActivo === 1}
      >
        <PasoFechaHora
          agenda={reserva.agenda}
          dia={reserva.dia}
          horario={reserva.horario}
          onFecha={reserva.elegirFecha}
          onHora={reserva.setHorario}
        />
      </BloqueReserva>

      <BloqueReserva
        anclaRef={refGusto}
        numero={3}
        icono={Heart}
        titulo="A tu gusto"
        descripcion="Opcional. El local lo tiene en cuenta al elegir tu mesa."
        hecho={todoListo && (preferencias.length > 0 || Boolean(ocasion) || Boolean(nota.trim()))}
        activo={todoListo}
      >
        <div className="reserva-gusto">
          {rasgosDelLocal.length > 0 && (
            <div className="reserva-gusto-grupo">
              <p className="reserva-gusto-titulo">¿Qué te gustaría?</p>
              <div className="reserva-chips" role="group" aria-label="Cómo te gustaría la mesa">
                {rasgosDelLocal.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className="reserva-chip"
                    aria-pressed={preferencias.includes(r)}
                    onClick={() => alternarPreferencia(r)}
                  >
                    {NOMBRE_RASGO.get(r)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="reserva-gusto-grupo">
            <p className="reserva-gusto-titulo">¿Celebráis algo?</p>
            <div className="reserva-chips" role="group" aria-label="Qué celebráis">
              {OCASIONES.map((o) => (
                <button
                  key={o}
                  type="button"
                  className="reserva-chip"
                  aria-pressed={ocasion === o}
                  onClick={() => setOcasion((x) => (x === o ? null : o))}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
          <label className="reserva-gusto-nota">
            <span>Algo más para el local</span>
            <input
              value={nota}
              maxLength={MAX_NOTA}
              placeholder="Vamos con un carrito de bebé…"
              onChange={(e) => setNota(e.target.value)}
            />
          </label>
        </div>
      </BloqueReserva>

      <BloqueReserva numero={4} titulo="Resumen" hecho={todoListo} activo={todoListo}>
        <ResumenReserva
          filas={[
            {
              etiqueta: 'Personas',
              valor: personas ? `${personas} ${personas === 1 ? 'persona' : 'personas'}` : null,
            },
            { etiqueta: 'Cuándo', valor: fechaTexto },
            {
              etiqueta: 'Mesa',
              valor: 'Te la da el local',
              nota: local.aceptarSolo ? 'Normalmente al momento' : 'Te avisamos en cuanto la tengas',
            },
            {
              etiqueta: 'Reserva',
              valor: formatearPrecio(cobro.precio),
              nota: consumo,
              fuerte: true,
            },
            ...(configurado ? [{ etiqueta: 'Si llegas tarde', valor: `Te guardan la mesa ${ajustes.tolerancia} min` }] : []),
          ]}
        />
      </BloqueReserva>
    </ReservaShell>
  )
}

export default ReservarConLugar
