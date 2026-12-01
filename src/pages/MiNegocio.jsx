import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { addDays, format, parse } from 'date-fns'
import { es } from 'date-fns/locale'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Banknote, CalendarDays, CalendarOff, CheckCheck, EyeOff, FileDown, Images, LayoutGrid, MessageSquareQuote, Pencil, Scissors, Timer, UserPlus, Users, UtensilsCrossed, ZapOff } from 'lucide-react'
import CabeceraNegocio from '../components/Negocio/CabeceraNegocio.jsx'
import CitaDueno from '../components/Negocio/CitaDueno.jsx'
import FichaLocal from '../components/Negocio/FichaLocal.jsx'
import FiltroCitas from '../components/Negocio/FiltroCitas.jsx'
import ContenidoCatalogo from '../components/Negocio/modales/ContenidoCatalogo.jsx'
import ContenidoFichaLocal from '../components/Negocio/modales/ContenidoFichaLocal.jsx'
import ContenidoMesas from '../components/Negocio/modales/ContenidoMesas.jsx'
import SalaTurno from '../components/Negocio/SalaTurno.jsx'
import SwitchEjemplo from '../components/Negocio/SwitchEjemplo.jsx'
import { EJEMPLOS, guardarEjemplo, leerEjemplo } from '../data/ejemplosNegocio.js'
import NegocioSuscripcion from '../components/Negocio/Suscripcion/NegocioSuscripcion.jsx'
import EstadoAprobado from '../components/Negocio/MiLocal/EstadoAprobado.jsx'
import EstadoRechazado from '../components/Negocio/MiLocal/EstadoRechazado.jsx'
import EstadoRevision from '../components/Negocio/MiLocal/EstadoRevision.jsx'
import SelectorMisLocales from '../components/Negocio/MiLocal/SelectorMisLocales.jsx'
import SinLocal from '../components/Negocio/MiLocal/SinLocal.jsx'
import NegocioSinLocal from '../components/SinSesion/NegocioSinLocal.jsx'
import ZonaLocal from '../components/Negocio/MiLocal/ZonaLocal.jsx'
import { ERROR_GUARDAR_EVENTO, MIS_LOCALES_EVENTO, actualizarMiLocal, borrarMiLocal, getMisLocales, guardarSeleccion, leerSeleccion, revisarAprobaciones, sincronizarMisLocales } from '../services/misLocales.js'
import { PaginaEsqueleto } from '../components/Esqueletos/Esqueletos.jsx'
import { reservasMesaDemo } from '../data/reservasMesaDemo.js'
import { darMesaDemo, mesaParaCita, rechazarMesaDemo, reservasPropiasDelLocal } from '../services/mesasDemo.js'
import { mesasDeLocal } from '../utils/mesas.js'
import ContenidoModalNegocio from '../components/Negocio/modales/ContenidoModalNegocio.jsx'
import ModalDiasLibres from '../components/Negocio/modales/ModalDiasLibres.jsx'
import ModalNegocioShell from '../components/Negocio/ModalNegocioShell.jsx'
import ResumenNegocio from '../components/Negocio/ResumenNegocio.jsx'
import TiraDias from '../components/Negocio/TiraDias.jsx'
import { DIAS_ADELANTE, DIAS_ATRAS, citasNegocioDemo } from '../data/citasNegocioDemo.js'
import { hayApi } from '../services/api.js'
import { getLocalById } from '../services/locales.js'
import {
  abrirDiasApi,
  aceptarCitaApi,
  asignarMesaApi,
  cargarCitasDelLocal,
  cargarDiasLibresApi,
  cargarEstadisticasApi,
  cerrarDiasApi,
  crearExpressApi,
  proponerHoraApi,
  rechazarCitaApi,
  retirarPropuestaApi,
} from '../services/citasNegocio.js'
import { quitarPropuestaDemo, reflejarPropuestaDemo } from '../services/propuestasDemo.js'
import { diasParaProponer } from '../utils/proponerHora.js'
import { saveFicha } from '../services/storage.js'
import { minutosHastaCita, textoEnCita } from '../utils/citasVista.js'
import {
  CANCELADA,
  CONFIRMADA,
  HORA_PROPUESTA,
  PENDIENTE,
  POR_TI,
  caducarPendientes,
  cambiosProponerHora,
  cambiosRetirarPropuesta,
  textoEstadoReserva,
  venceLaPropuesta,
} from '../utils/estadosCita.js'
import { pausaActiva, textoHasta } from '../utils/pausaAgenda.js'
import { notaDeComentarios, tipoDeLocal } from '../utils/fichaLocal.js'
import { descargarPdfCitas } from '../utils/pdfCitasNegocio.js'
import { codigoDia, fotosDe, horaAmPm as horaDeMinutos, minutosAbierto, nuevoId, turnosDelDia } from '../utils/fichaLocal.js'
import './miNegocio.css'

gsap.registerPlugin(useGSAP)

/* Locales del dueño mientras no hay sesión: uno de cada tipo, elegibles con
   el switch de arriba (components/Negocio/SwitchEjemplo.jsx).
   - Sara (servicio): abre 9:00–18:00 cada 90 min. Citas en data/citasNegocioDemo.js.
   - Al Medio (mesas): abre 10:00–21:00, reservas de 1 h. data/reservasMesaDemo.js.
   - Energym (suscripción): socios y pagos. data/sociosDemo.js. */

/* Reloj fijo del mock, para ver el timeline a mitad de turno mientras se estila. */
const AHORA_DEMO = new Date()

const MODALES = {
  siguiente: { titulo: 'Siguiente cita', subtitulo: 'Quién viene ahora', tono: 'verde', Icono: Timer },
  ocupacion: { titulo: 'Ocupación del día', subtitulo: 'Turnos del local', tono: 'verde', Icono: Users },
  estimado: { titulo: 'Estimado', subtitulo: 'Dinero del día', tono: 'verde', Icono: Banknote },
  pausa: { titulo: 'Pausar agenda', subtitulo: 'Cerrar reservas un rato', tono: 'amarillo', Icono: ZapOff },
  express: { titulo: 'Cliente express', subtitulo: 'Llega sin reserva', tono: 'verde', Icono: UserPlus },
  libres: { titulo: 'Días libres', subtitulo: 'Festivos, tardes y vacaciones', tono: 'amarillo', Icono: CalendarOff },
  opiniones: { titulo: 'Opiniones', subtitulo: 'Lo que dicen de tu local', tono: 'verde', Icono: MessageSquareQuote },
  galeria: { titulo: 'Galería', subtitulo: 'Fotos del local', tono: 'verde', Icono: Images },
  editar: { titulo: 'Editar local', subtitulo: 'Datos de tu ficha', tono: 'verde', Icono: Pencil },
  servicios: { titulo: 'Servicios', subtitulo: 'Lo que ofreces', tono: 'verde', Icono: Scissors },
  servicio: { titulo: 'Servicio', subtitulo: 'Precio y duración', tono: 'verde', Icono: Scissors },
  mesas: { titulo: 'Mesas', subtitulo: 'El plano de tu sala', tono: 'verde', Icono: LayoutGrid },
  mesa: { titulo: 'Mesa', subtitulo: 'Asientos y dónde está', tono: 'verde', Icono: LayoutGrid },
  reservaMesa: { titulo: 'Reservas de mesa', subtitulo: 'Precio, aforo y llegadas tarde', tono: 'verde', Icono: UtensilsCrossed },
  asignar: { titulo: 'Dar mesas solo', subtitulo: 'Cuándo da la mesa Citaly', tono: 'amarillo', Icono: CheckCheck },
  fotosZonas: { titulo: 'Fotos de tus zonas', subtitulo: 'Lo que ve el cliente de su mesa', tono: 'verde', Icono: Images },
}

const MODALES_FICHA = new Set(['opiniones', 'galeria', 'editar'])
const MODALES_CATALOGO = new Set(['servicios', 'servicio'])
const MODALES_MESAS = new Set(['mesas', 'mesa', 'reservaMesa', 'asignar', 'fotosZonas'])

const FILTROS = [
  { id: 'todas', label: 'Todas' },
  { id: 'pendientes', label: 'Pendientes' },
  { id: 'confirmadas', label: 'Confirmadas' },
  { id: 'atendidas', label: 'Atendidas' },
  { id: 'canceladas', label: 'Canceladas' },
]

function conMayuscula(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/* Cómo se llama el día elegido en el título de la lista. */
function nombreDelDia(desplazamiento, fecha) {
  if (desplazamiento === 0) return 'de hoy'
  if (desplazamiento === -1) return 'de ayer'
  if (desplazamiento === 1) return 'de mañana'
  return `del ${format(fecha, 'EEEE d', { locale: es })}`
}

const VACIO_FILTRO = {
  todas: 'No hay nada en la agenda de hoy.',
  pendientes: 'Nada por confirmar. Todo al día.',
  confirmadas: 'No quedan citas confirmadas por llegar.',
  atendidas: 'Todavía no has atendido a nadie hoy.',
  canceladas: 'Ninguna cancelación hoy.',
}

const FRANJAS = [
  { id: 'manana', label: 'Mañana', hasta: 12 * 60 },
  { id: 'tarde', label: 'Tarde', hasta: 18 * 60 },
  { id: 'noche', label: 'Noche', hasta: 24 * 60 },
]

function aMinutos(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number)
  return h * 60 + (m || 0)
}

function agruparPorFranja(citas) {
  return FRANJAS.map((franja, i) => {
    const desde = i ? FRANJAS[i - 1].hasta : 0
    return {
      ...franja,
      citas: citas.filter((c) => {
        const min = aMinutos(c.horario)
        return min >= desde && min < franja.hasta
      }),
    }
  }).filter((f) => f.citas.length)
}

function nombreCorto(nombreCompleto) {
  const partes = String(nombreCompleto || '').trim().split(/\s+/)
  if (partes.length <= 1) return partes[0] || '—'
  const apellido = partes[partes.length - 1]
  return `${partes[0]} ${apellido.charAt(0)}.`
}

function horaAmPm(fecha, horario) {
  const d = parse(`${fecha} ${horario}`, 'yyyy-MM-dd HH:mm', new Date())
  return format(d, 'h:mm a')
}

function valorMinutosHasta(minutos) {
  if (minutos < 0) return 'Pasó'
  if (minutos < 60) return `${minutos} min`
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (resto === 0) return horas === 1 ? '1 hora' : `${horas} h`
  return `${horas} h ${resto}m`
}

/* Cada cita cae en un solo grupo del filtro. Empezada y confirmada cuenta como atendida. */
function grupoCita(cita, ahora) {
  if (cita.estadoReserva === CANCELADA) return 'canceladas'
  if (cita.estadoReserva === PENDIENTE || cita.estadoReserva === POR_TI || cita.estadoReserva === HORA_PROPUESTA) {
    return 'pendientes'
  }
  return minutosHastaCita(cita, ahora) <= 0 ? 'atendidas' : 'confirmadas'
}

function enCurso(cita, ahora) {
  if (cita.estadoReserva === CANCELADA) return false
  const min = minutosHastaCita(cita, ahora)
  return min <= 0 && min > -(cita.duracion ?? 30)
}

function relativoCita(cita, ahora) {
  if (cita.estadoReserva === CANCELADA) return 'cancelada'
  if (enCurso(cita, ahora)) return 'en curso'
  return textoEnCita(cita, ahora)
}

function detalleOcupacion(porcentaje) {
  if (porcentaje >= 85) return 'Casi lleno'
  if (porcentaje >= 60) return 'Buen ritmo'
  if (porcentaje >= 30) return 'Hay huecos'
  return 'Día tranquilo'
}

function resumenDelDia(citas, ahora, local) {
  const apertura = aMinutos(local.horarioApertura)
  const cierre = apertura + minutosAbierto(local.horarioApertura, local.horarioCierre)
  /* Cuántas cosas a la vez puede atender el local: una cita por turno en uno
     de servicio, mesas que se reservan por Citaly en uno de mesas. */
  const esMesa = tipoDeLocal(local) === 'mesa'
  const enParalelo = esMesa ? mesasDeLocal(local).filter((m) => m.online).length : 1
  const capacidad =
    turnosDelDia(local.horarioApertura, local.horarioCierre, local.intervaloMinutos).length * Math.max(1, enParalelo)

  const activas = citas.filter((c) => c.estadoReserva !== CANCELADA)
  const proximas = activas
    .filter((c) => minutosHastaCita(c, ahora) > 0)
    .sort((a, b) => minutosHastaCita(a, ahora) - minutosHastaCita(b, ahora))
  const [siguiente, despues] = proximas
  const porGrupo = (g) => citas.filter((c) => grupoCita(c, ahora) === g)
  /* En mesas gratis cuenta el consumo mínimo comprometido (c.estimado). */
  const suma = (lista) => lista.reduce((t, c) => t + (c.estimado ?? c.precio ?? 0), 0)

  const atendidas = porGrupo('atendidas')
  const confirmadas = porGrupo('confirmadas')
  const pendientes = porGrupo('pendientes')

  const ocupados = activas.length
  const libres = Math.max(capacidad - ocupados, 0)
  const porcentaje = capacidad ? Math.min(Math.round((ocupados / capacidad) * 100), 100) : 0

  const iniH = Math.floor(apertura / 60)
  const finH = Math.ceil(cierre / 60)
  const horaAhora = ahora.getHours() < iniH && finH > 24 ? ahora.getHours() + 24 : ahora.getHours()
  const porHora = []
  for (let h = iniH; h < finH; h++) {
    porHora.push({
      etiqueta: String(h % 12 || 12),
      cantidad: activas.filter((c) => Math.floor(aMinutos(c.horario) / 60) === h % 24).length,
      esAhora: h === horaAhora,
      pasada: h < horaAhora,
      hora: h % 24,
    })
  }
  const pico = porHora.reduce((max, f) => (f.cantidad > (max?.cantidad ?? 0) ? f : max), null)

  const cobrado = suma(atendidas)
  const total = suma(activas)

  return {
    siguiente: siguiente
      ? {
          valor: valorMinutosHasta(minutosHastaCita(siguiente, ahora)),
          minutos: minutosHastaCita(siguiente, ahora),
          cliente: nombreCorto(siguiente.cliente),
          hora: horaAmPm(siguiente.fecha, siguiente.horario),
          citaId: siguiente.id,
        }
      : null,
    despues: despues ?? null,
    ocupacion: {
      porcentaje,
      detalle: detalleOcupacion(porcentaje),
      capacidad,
      unidad: esMesa ? 'huecos' : 'turnos',
      ocupados,
      libres,
      ventana: `${horaDeMinutos(apertura)} – ${horaDeMinutos(cierre)}`,
      segmentos: [
        { id: 'atendidas', label: 'Atendidas', cantidad: atendidas.length, color: 'var(--primary-color-weak)' },
        { id: 'confirmadas', label: 'Confirmadas', cantidad: confirmadas.length, color: 'var(--primary-color)' },
        { id: 'pendientes', label: 'Pendientes', cantidad: pendientes.length, color: 'var(--yellow-color)' },
        { id: 'libres', label: 'Libres', cantidad: libres, color: 'var(--neutro-apagado, #3a403e)' },
      ],
      porHora,
      horaPico: pico ? horaDeMinutos(pico.hora * 60) : null,
    },
    estimado: {
      total,
      cobrado,
      citasHoy: activas.length,
      promedio: activas.length ? Math.round(total / activas.length) : 0,
      propinas: Math.round(cobrado * 0.1),
      partes: [
        { id: 'cobrado', label: 'Cobrado', ayuda: `${atendidas.length} atendidas`, monto: cobrado, color: 'var(--primary-color)' },
        {
          id: 'por-cobrar',
          label: 'Por cobrar',
          ayuda: `${confirmadas.length} confirmadas por llegar`,
          monto: suma(confirmadas),
          color: 'var(--primary-color-weak)',
        },
        {
          id: 'en-duda',
          label: 'En el aire',
          ayuda: `${pendientes.length} sin confirmar`,
          monto: suma(pendientes),
          color: 'var(--yellow-color)',
        },
      ],
    },
  }
}

/* Un local recién creado empieza con la agenda vacía: nada de clientes de mentira. */
function agendaDemo(local) {
  const esMesa = tipoDeLocal(local) === 'mesa'
  /* Las reservas de mesa hechas en este navegador también salen: así se
     prueba entero «reservar sin mesa → el dueño la da» (services/mesasDemo.js). */
  const propias = esMesa && !hayApi ? reservasPropiasDelLocal(local) : []
  if (local.propio) return propias
  return esMesa ? [...reservasMesaDemo(local, AHORA_DEMO), ...propias] : citasNegocioDemo(local, AHORA_DEMO)
}

function NegocioAgenda({ idLocal, cabeceraExtra }) {
  const [local, setLocal] = useState(() => getLocalById(idLocal))
  const [citas, setCitas] = useState(() => agendaDemo(getLocalById(idLocal)))
  const esMesa = tipoDeLocal(local) === 'mesa'
  const palabra = esMesa ? 'Reservas' : 'Citas'
  const [filtro, setFiltro] = useState('todas')
  /* El día que se está mirando. Solo uno a la vez: la tira de arriba deja
     moverse por la semana sin juntar todas las citas en un bulto. */
  const hoyClave = format(AHORA_DEMO, 'yyyy-MM-dd')
  const [diaElegido, setDiaElegido] = useState(hoyClave)
  /* El reloj de verdad, para lo que caduca solo (la pausa). */
  const [reloj, setReloj] = useState(() => new Date())
  const [modal, setModal] = useState(null)
  const [modalAbierto, setModalAbierto] = useState(false)
  const listaRef = useRef(null)

  /* Con backend, el local propio enseña sus citas de verdad, y se vuelven a
     pedir cada 30 s (llegan reservas nuevas mientras el dueño mira). */
  const conServidor = hayApi && Boolean(local?.propio)
  const [errorCitas, setErrorCitas] = useState(null)
  /* Sube para volver a pedir las citas al momento (p. ej. tras un cliente express). */
  const [vuelta, setVuelta] = useState(0)
  /* «Esta semana te vieron N personas» (backend 016). */
  const [vistas, setVistas] = useState(null)
  useEffect(() => {
    if (!conServidor) return undefined
    let vivo = true
    cargarEstadisticasApi(idLocal)
      .then((e) => vivo && setVistas(e))
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [conServidor, idLocal])

  useEffect(() => {
    let vivo = true
    const traer = () => {
      if (!conServidor) return
      cargarCitasDelLocal(idLocal)
        .then((lista) => {
          if (!vivo) return
          setCitas(caducarPendientes(lista))
          setErrorCitas(null)
        })
        .catch((error) => {
          if (vivo) setErrorCitas(error?.message || 'No se pudieron traer las citas.')
        })
    }
    traer()
    const tick = () => {
      if (conServidor) traer()
      else setCitas((prev) => caducarPendientes(prev))
      setReloj(new Date())
    }
    const id = setInterval(tick, 30000)
    return () => {
      vivo = false
      clearInterval(id)
    }
  }, [conServidor, idLocal, vuelta])

  /* El resumen de arriba (siguiente, ocupación, estimado) es siempre de hoy.
     La lista de abajo es del día elegido. */
  const citasHoy = useMemo(() => citas.filter((c) => c.fecha === hoyClave), [citas, hoyClave])
  const citasDelDia = useMemo(() => citas.filter((c) => c.fecha === diaElegido), [citas, diaElegido])
  const resumen = useMemo(() => resumenDelDia(citasHoy, AHORA_DEMO, local), [citasHoy, local])

  const dias = useMemo(() => {
    const lista = []
    for (let d = -DIAS_ATRAS; d <= DIAS_ADELANTE; d++) {
      const fecha = addDays(AHORA_DEMO, d)
      const clave = format(fecha, 'yyyy-MM-dd')
      lista.push({
        clave,
        fecha,
        desplazamiento: d,
        abre: local.dias.includes(codigoDia(fecha)),
        cantidad: citas.filter((c) => c.fecha === clave && c.estadoReserva !== CANCELADA).length,
      })
    }
    return lista
  }, [citas, local.dias])
  const diaActual = dias.find((d) => d.clave === diaElegido) ?? dias.find((d) => d.desplazamiento === 0)
  const esHoy = diaActual.desplazamiento === 0
  const esPasado = diaActual.desplazamiento < 0

  const elegirDia = (clave) => {
    setDiaElegido(clave)
    setFiltro('todas')
  }

  const enPausa = pausaActiva(local.pausa, reloj)
  const notaLocal = useMemo(() => notaDeComentarios(local), [local])
  const fotos = useMemo(() => fotosDe(local), [local])
  const conHora = useMemo(
    () => citasDelDia.map((c) => ({ ...c, horaTexto: horaAmPm(c.fecha, c.horario) })),
    [citasDelDia],
  )
  const hoyConHora = useMemo(
    () => citasHoy.map((c) => ({ ...c, horaTexto: horaAmPm(c.fecha, c.horario) })),
    [citasHoy],
  )
  const citaSiguiente = hoyConHora.find((c) => c.id === resumen.siguiente?.citaId)
  const despues = resumen.despues ? hoyConHora.find((c) => c.id === resumen.despues.id) : null

  const cantidades = useMemo(
    () =>
      conHora.reduce(
        (acc, c) => {
          acc[grupoCita(c, AHORA_DEMO)] += 1
          return acc
        },
        { todas: conHora.length, pendientes: 0, confirmadas: 0, atendidas: 0, canceladas: 0 }
      ),
    [conHora]
  )
  const opcionesFiltro = useMemo(() => FILTROS.map((f) => ({ ...f, cantidad: cantidades[f.id] })), [cantidades])
  const visibles = useMemo(
    () => (filtro === 'todas' ? conHora : conHora.filter((c) => grupoCita(c, AHORA_DEMO) === filtro)),
    [conHora, filtro]
  )
  const franjas = useMemo(
    () => agruparPorFranja([...visibles].sort((a, b) => aMinutos(a.horario) - aMinutos(b.horario))),
    [visibles]
  )

  const abrirModal = (tipo, extra) => {
    setModal({ tipo, ...extra })
    setModalAbierto(true)
  }
  const cerrarModal = useCallback(() => setModalAbierto(false), [])
  /* Se pinta al momento; con backend, si el servidor no deja, se deshace. */
  const cambiarEstado = (id, estadoReserva) => {
    const antes = citas.find((c) => c.id === id)
    setCitas((prev) => prev.map((c) => (c.id === id ? { ...c, estadoReserva } : c)))
    if (!conServidor || !antes) return
    const llamada = estadoReserva === CANCELADA ? rechazarCitaApi(idLocal, id) : aceptarCitaApi(idLocal, id)
    llamada.catch((error) => {
      setCitas((prev) => prev.map((c) => (c.id === id ? { ...c, estadoReserva: antes.estadoReserva } : c)))
      setErrorCitas(error?.message || 'No se pudo cambiar la cita.')
    })
  }

  /* Mesas (018): aceptar y dar la mesa a la vez. Sin vuelta atrás. */
  const [asignando, setAsignando] = useState(null)
  const darMesa = (cita, mesaIds) => {
    const antes = citas.find((c) => c.id === cita.id)
    if (!antes) return
    const mesa = mesaParaCita(local, mesaIds)
    const gente = `${antes.personas} ${antes.personas === 1 ? 'persona' : 'personas'}`
    setCitas((prev) =>
      prev.map((c) =>
        c.id === cita.id ? { ...c, estadoReserva: POR_TI, mesaIds, linea: `${mesa?.codigo ?? 'Mesa'} · ${gente}`, detalle: mesa?.ubicacion ?? c.detalle } : c,
      ),
    )
    setAsignando(null)
    if (!conServidor) {
      if (antes.propiaDemo) darMesaDemo(local, cita.id, mesaIds)
      return
    }
    asignarMesaApi(idLocal, cita.id, mesaIds).catch((error) => {
      setCitas((prev) => prev.map((c) => (c.id === cita.id ? antes : c)))
      setErrorCitas(error?.message || 'No se pudo dar la mesa.')
      setVuelta((v) => v + 1)
    })
  }
  const rechazarReserva = (cita) => {
    setAsignando(null)
    cambiarEstado(cita.id, CANCELADA)
    if (!conServidor && cita.propiaDemo) rechazarMesaDemo(cita.id)
  }

  /* Mover la hora: igual que cambiarEstado, se pinta al momento y se deshace
     si el servidor no deja. Sin backend, la propuesta se copia a Mis citas de
     este navegador para poder probar el camino del cliente. */
  const enParalelo = esMesa ? Math.max(1, mesasDeLocal(local).filter((m) => m.online).length) : 1
  const moverCita = (id, cambios, llamarApi, enDemo) => {
    const antes = citas.find((c) => c.id === id)
    if (!antes) return
    setCitas((prev) => prev.map((c) => (c.id === id ? { ...c, ...cambios } : c)))
    if (!conServidor) {
      enDemo(antes)
      return
    }
    llamarApi().catch((error) => {
      setCitas((prev) => prev.map((c) => (c.id === id ? antes : c)))
      setErrorCitas(error?.message || 'No se pudo mover la cita.')
    })
  }
  const proponerHora = (id, nueva) => {
    const cambios = cambiosProponerHora(nueva)
    moverCita(id, cambios, () => proponerHoraApi(idLocal, id, nueva), (antes) =>
      reflejarPropuestaDemo(local, antes, cambios.propuesta),
    )
  }
  const retirarPropuesta = (id) =>
    moverCita(id, cambiosRetirarPropuesta(), () => retirarPropuestaApi(idLocal, id), (antes) => quitarPropuestaDemo(local, antes))

  /* Devuelve false si el navegador no tiene sitio (pasa con muchas fotos).
     Con backend, el local propio se guarda en el servidor (misLocales). */
  const guardarFicha = (cambios) => {
    const guardado = local?.propio && hayApi ? actualizarMiLocal(idLocal, cambios) : saveFicha(idLocal, cambios)
    if (guardado) setLocal((prev) => ({ ...prev, ...cambios }))
    return guardado
  }

  const agregarFotos = (nuevas) => {
    const urls = [...fotos, ...nuevas]
    return guardarFicha({ urls, url: local.url || urls[0] })
  }

  /* Si se quita la portada, la siguiente foto pasa a serlo. */
  const quitarFoto = (foto) => {
    const urls = fotos.filter((f) => f !== foto)
    return guardarFicha({ urls, url: foto === local.url ? urls[0] : local.url })
  }

  /* Días libres: con backend en el servidor; en la demo, en la ficha de este navegador. */
  const diasLibres = conServidor
    ? {
        cargar: () => cargarDiasLibresApi(idLocal),
        cerrar: async (datos) => {
          const r = await cerrarDiasApi(idLocal, datos)
          setVuelta((v) => v + 1)
          return r
        },
        abrir: (grupo) => abrirDiasApi(idLocal, grupo),
      }
    : {
        cargar: async () => getLocalById(idLocal)?.diasLibres ?? [],
        cerrar: async (datos) => {
          const b = {
            grupo: nuevoId('libre'),
            desde: datos.desde,
            hasta: datos.hasta,
            hora_inicio: datos.horaInicio,
            hora_fin: datos.horaFin,
            motivo: datos.motivo,
          }
          guardarFicha({ diasLibres: [...(getLocalById(idLocal)?.diasLibres ?? []), b] })
          return { reservasAfectadas: 0 }
        },
        abrir: async (grupo) =>
          guardarFicha({ diasLibres: (getLocalById(idLocal)?.diasLibres ?? []).filter((b) => b.grupo !== grupo) }),
      }

  const pausar = (pausa) => {
    guardarFicha({ pausa })
    cerrarModal()
  }

  const reanudar = () => {
    guardarFicha({ pausa: null })
    cerrarModal()
  }

  /* El cliente express entra en la agenda de hoy ya confirmado: está en la
     puerta. Se vuelve a hoy para verlo en su sitio. */
  const [errorExpress, setErrorExpress] = useState(null)
  const agregarCitaExpress = async (datos) => {
    /* Con backend se guarda en el servidor y OCUPA el turno: nadie puede
       reservar esa hora por la app (antes solo vivía en esta pantalla). */
    if (conServidor) {
      try {
        setErrorExpress(null)
        await crearExpressApi(idLocal, datos)
        setVuelta((v) => v + 1)
        elegirDia(hoyClave)
        cerrarModal()
      } catch (error) {
        setErrorExpress(error?.message || 'No se pudo apuntar. Prueba otra vez.')
      }
      return
    }
    setCitas((prev) => [
      ...prev,
      {
        ...datos,
        id: nuevoId('express'),
        fecha: hoyClave,
        esLugar: esMesa,
        express: true,
        estadoReserva: CONFIRMADA,
        creadaEn: new Date().toISOString(),
      },
    ])
    elegirDia(hoyClave)
    cerrarModal()
  }

  const exportarPdf = () => {
    if (!visibles.length) return
    const ordenadas = [...visibles].sort((a, b) => aMinutos(a.horario) - aMinutos(b.horario))
    descargarPdfCitas({
      localNombre: local.localName,
      fechaTexto: format(diaActual.fecha, "EEEE d 'de' MMMM yyyy", { locale: es }),
      filtroLabel: FILTROS.find((f) => f.id === filtro)?.label ?? 'Todas',
      citas: ordenadas.map((cita) => ({
        ...cita,
        estadoPdf: enCurso(cita, AHORA_DEMO)
          ? 'En curso'
          : grupoCita(cita, AHORA_DEMO) === 'atendidas'
            ? 'Atendida'
            : textoEstadoReserva(cita.estadoReserva, { dueno: true }),
      })),
    })
  }

  const configModal = MODALES[modal?.tipo] ?? {}

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.from('.negocio-citas-item', {
        y: 16,
        autoAlpha: 0,
        duration: 0.45,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity,visibility',
      })
    },
    { scope: listaRef, dependencies: [filtro, diaElegido] }
  )

  return (
    <>
      <div className="negocio-tablero">
      {cabeceraExtra}
      {errorCitas && (
        <p className="mi-local-oculto" role="alert">
          <span>{errorCitas}</span>
          <button type="button" onClick={() => setErrorCitas(null)}>
            Entendido
          </button>
        </p>
      )}
      <CabeceraNegocio
        idLocal={idLocal}
        nombre={local.localName}
        url={local.url}
        categoria={local.categoria}
        nota={notaLocal.nota}
        opiniones={notaLocal.cantidad}
        fotos={fotos}
        abreHoy={local.dias.includes(codigoDia(AHORA_DEMO))}
        recibiendo
        pausada={enPausa}
        apertura={local.horarioApertura}
        cierre={local.horarioCierre}
        ahora={AHORA_DEMO}
        onGaleria={() => abrirModal('galeria')}
        onEditar={() => abrirModal('editar')}
        animacionPausada={modalAbierto}
      />
      <ResumenNegocio
        siguiente={resumen.siguiente}
        ocupacion={resumen.ocupacion}
        estimado={resumen.estimado}
        onSiguiente={() => abrirModal('siguiente')}
        onOcupacion={() => abrirModal('ocupacion')}
        onEstimado={() => abrirModal('estimado')}
        onPausarAgenda={() => abrirModal('pausa')}
        onClienteExpress={() => abrirModal('express')}
        pausa={enPausa ? { hasta: textoHasta(new Date(local.pausa.hasta)) } : null}
        onDiasLibres={() => abrirModal('libres')}
        aceptarSolo={Boolean(local.aceptarSolo)}
        onAceptarSolo={esMesa ? () => abrirModal('asignar') : (aceptarSolo) => guardarFicha({ aceptarSolo })}
        etiquetaSolo={esMesa ? 'Dar mesas solo' : undefined}
        ayudaSolo={esMesa ? 'Citaly da la mesa sola en los casos que tú elijas' : undefined}
        vistas={vistas}
      />
      <div className="negocio-citas">
        <header className="negocio-citas-encabezado">
          <div>
            <h2 className="negocio-citas-titulo">
              {palabra} {nombreDelDia(diaActual.desplazamiento, diaActual.fecha)}
            </h2>
            <p className="negocio-citas-fecha">
              <span>{conMayuscula(format(diaActual.fecha, "EEEE d 'de' MMMM", { locale: es }))}</span>
              {!esHoy && (
                <button type="button" className="negocio-citas-hoy" onClick={() => elegirDia(hoyClave)}>
                  <CalendarDays size={13} strokeWidth={2.25} aria-hidden="true" />
                  Volver a hoy
                </button>
              )}
            </p>
          </div>
          <div className="negocio-citas-acciones">
            <p className="negocio-citas-contador">
              <strong>{conHora.length - cantidades.canceladas}</strong> en agenda
            </p>
            <button
              type="button"
              className="negocio-citas-pdf"
              onClick={exportarPdf}
              disabled={!visibles.length}
            >
              <FileDown size={16} strokeWidth={2.25} />
              PDF
            </button>
          </div>
        </header>

        <TiraDias dias={dias} seleccionada={diaElegido} onElegir={elegirDia} />

        {esMesa && diaActual.abre && (
          <SalaTurno
            key={diaElegido}
            local={local}
            citas={citasDelDia}
            ahora={reloj}
            esHoy={esHoy}
            esPasado={esPasado}
            asignando={asignando}
            onAsignando={setAsignando}
            onAsignar={darMesa}
            onRechazar={rechazarReserva}
          />
        )}

        {diaActual.abre && conHora.length > 0 && (
          <FiltroCitas opciones={opcionesFiltro} activo={filtro} onCambiar={setFiltro} />
        )}

        <div className="negocio-citas-lista" ref={listaRef}>
          {visibles.length === 0 && (
            <div className="negocio-citas-vacio negocio-citas-item">
              <span className="negocio-citas-vacio-luna" aria-hidden="true" />
              <p>
                {!diaActual.abre
                  ? 'Ese día no abres.'
                  : conHora.length === 0
                    ? esPasado
                      ? `Ese día no tuviste ${palabra.toLowerCase()}.`
                      : `Todavía no hay ${palabra.toLowerCase()} para ese día.`
                    : esHoy
                      ? VACIO_FILTRO[filtro]
                      : 'Nada con ese filtro ese día.'}
              </p>
            </div>
          )}
          {franjas.map((franja) => (
            <section key={franja.id} className="negocio-franja" aria-label={`Citas de la ${franja.label.toLowerCase()}`}>
              <header className="negocio-franja-cabecera negocio-citas-item">
                <h3 className="negocio-franja-titulo">{franja.label}</h3>
                <span className="negocio-franja-cuenta">
                  {franja.citas.length} {(esMesa ? 'reserva' : 'cita') + (franja.citas.length === 1 ? '' : 's')}
                </span>
              </header>
              <div className="negocio-franja-lista">
                {franja.citas.map((cita) => {
                  const ahoraEnCurso = enCurso(cita, AHORA_DEMO)
                  return (
                    <div key={cita.id} className="negocio-citas-item">
                      <CitaDueno
                        {...cita}
                        hora={cita.horario}
                        relativo={relativoCita(cita, AHORA_DEMO)}
                        destacada={ahoraEnCurso}
                        atendida={!ahoraEnCurso && grupoCita(cita, AHORA_DEMO) === 'atendidas'}
                        onConfirmar={
                          cita.estadoReserva === PENDIENTE && !esPasado
                            ? cita.esLugar
                              ? () => setAsignando(cita.id)
                              : () => cambiarEstado(cita.id, POR_TI)
                            : undefined
                        }
                        onRechazar={
                          cita.estadoReserva === PENDIENTE && !esPasado ? () => rechazarReserva(cita) : undefined
                        }
                        localNombre={local.localName}
                        propuestaVence={cita.estadoReserva === HORA_PROPUESTA ? venceLaPropuesta(cita) : null}
                        diasProponer={() => diasParaProponer(local, citas, cita, { ahora: new Date(), enParalelo })}
                        onProponer={(nueva) => proponerHora(cita.id, nueva)}
                        onRetirarPropuesta={!esPasado ? () => retirarPropuesta(cita.id) : undefined}
                      />
                    </div>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </div>

      <FichaLocal
        local={local}
        onEditar={(seccion) => abrirModal('editar', { seccion })}
        onOpiniones={() => abrirModal('opiniones')}
        onCatalogo={(tipo) => abrirModal(tipo)}
      />
      </div>

      <ModalNegocioShell
        abierto={modalAbierto}
        titulo={modal?.titulo ?? configModal.titulo}
        subtitulo={configModal.subtitulo}
        tono={configModal.tono}
        Icono={configModal.Icono}
        vista={`${modal?.tipo}-${modal?.id ?? modal?.usuarioId ?? modal?.seccion ?? ''}`}
        onCerrar={cerrarModal}
      >
        {MODALES_MESAS.has(modal?.tipo) ? (
          <ContenidoMesas
            modal={modal}
            local={local}
            onNavegar={setModal}
            onGuardar={(cambios, siguiente) => {
              if (guardarFicha(cambios) === false) return false
              if (siguiente) setModal(siguiente)
              else cerrarModal()
              return true
            }}
          />
        ) : MODALES_CATALOGO.has(modal?.tipo) ? (
          <ContenidoCatalogo
            modal={modal}
            local={local}
            onNavegar={setModal}
            onGuardar={(cambios, siguiente) => {
              guardarFicha(cambios)
              setModal(siguiente)
            }}
          />
        ) : MODALES_FICHA.has(modal?.tipo) ? (
          <ContenidoFichaLocal
            modal={modal}
            local={local}
            onPortada={(foto) => guardarFicha({ url: foto, urls: fotos })}
            onAgregarFotos={agregarFotos}
            onQuitarFoto={quitarFoto}
            onGuardar={(cambios) => {
              guardarFicha(cambios)
              cerrarModal()
            }}
          />
        ) : modal?.tipo === 'libres' ? (
          <ModalDiasLibres api={diasLibres} ahora={reloj} />
        ) : (
          <ContenidoModalNegocio
            modal={modal}
            resumen={{ ...resumen, despues }}
            citas={hoyConHora}
            citaSiguiente={citaSiguiente}
            ahora={AHORA_DEMO}
            local={local}
            pausa={local.pausa}
            reloj={reloj}
            onPausar={pausar}
            onReanudar={reanudar}
            onAgregarCita={agregarCitaExpress}
            errorExpress={errorExpress}
          />
        )}
      </ModalNegocioShell>
    </>
  )
}

/* La página. Arriba, los locales del usuario (si tiene) y el switch de
   ejemplos de la demo. Debajo, según el local elegido:
     - en revisión            → qué está pasando y qué viene
     - aprobado sin completar → la bienvenida y lo que falta
     - listo (o un ejemplo)   → el panel de su tipo, y al final la zona
                                para ocultarlo o eliminarlo
   Tras eliminar, la pantalla sin local con Taly frente al cartel. */
function MiNegocio() {
  const [misLocales, setMisLocales] = useState(() => {
    revisarAprobaciones()
    return getMisLocales()
  })
  const [ejemplo, setEjemplo] = useState(leerEjemplo)
  /* Con cuenta real no hay locales «de ejemplo»: solo los de esa cuenta. Se
     abre el que estaba mirando (si sigue siendo suyo) o el primero. */
  const [seleccion, setSeleccion] = useState(() => {
    const guardada = leerSeleccion()
    if (!hayApi) return guardada ?? { tipo: 'demo', id: leerEjemplo() }
    const mios = getMisLocales()
    if (guardada?.tipo === 'propio' && mios.some((l) => l.id === guardada.id)) return guardada
    return { tipo: 'propio', id: mios[0]?.id ?? null }
  })
  const [fuera, setFuera] = useState(null) // null | { simulado }
  /* Sube al ocultar/mostrar o guardar el punto: el panel vuelve a leer el local. */
  const [version, setVersion] = useState(0)
  /* Con backend: hasta que llega la lista del servidor no se decide nada
     (si no, una cuenta con local vería un instante «Crea tu local»). */
  const [sincronizado, setSincronizado] = useState(!hayApi)
  const [errorServidor, setErrorServidor] = useState(null)

  useEffect(() => {
    if (!hayApi) return undefined
    let vivo = true
    const alCambiar = () => {
      if (vivo) setMisLocales(getMisLocales())
    }
    const alFallar = (e) => {
      if (vivo) setErrorServidor(e.detail?.mensaje ?? 'No se pudo guardar en el servidor.')
    }
    window.addEventListener(MIS_LOCALES_EVENTO, alCambiar)
    window.addEventListener(ERROR_GUARDAR_EVENTO, alFallar)
    sincronizarMisLocales()
      .catch((error) => {
        if (vivo) setErrorServidor(error?.message || 'No se pudo hablar con el servidor.')
      })
      .finally(() => {
        if (vivo) {
          setMisLocales(getMisLocales())
          setSincronizado(true)
        }
      })
    return () => {
      vivo = false
      window.removeEventListener(MIS_LOCALES_EVENTO, alCambiar)
      window.removeEventListener(ERROR_GUARDAR_EVENTO, alFallar)
    }
  }, [])

  const propio =
    seleccion.tipo === 'propio'
      ? (misLocales.find((l) => l.id === seleccion.id) ?? (hayApi ? (misLocales[0] ?? null) : null))
      : null
  const actual = EJEMPLOS.find((e) => e.id === ejemplo) ?? EJEMPLOS[0]
  const idLocal = propio?.id ?? actual.idLocal
  const tipoPanel = propio ? propio.tipo : actual.tipo
  /* El local con sus cambios (oculto, punto…), para la zona y el aviso. */
  const local = getLocalById(idLocal)

  const recargar = useCallback(() => setMisLocales(getMisLocales()), [])

  const elegirPropio = (id) => {
    const s = { tipo: 'propio', id }
    guardarSeleccion(s)
    setSeleccion(s)
    window.scrollTo({ top: 0 })
  }

  const elegirEjemplo = (id) => {
    guardarEjemplo(id)
    setEjemplo(id)
    const s = { tipo: 'demo', id }
    guardarSeleccion(s)
    setSeleccion(s)
  }

  const volverAEjemplos = () => {
    if (hayApi) {
      const primero = getMisLocales()[0]?.id ?? null
      if (primero) guardarSeleccion({ tipo: 'propio', id: primero })
      setSeleccion({ tipo: 'propio', id: primero })
      return
    }
    const s = { tipo: 'demo', id: ejemplo }
    guardarSeleccion(s)
    setSeleccion(s)
  }

  const cambioDeEstado = useCallback(
    (info) => {
      recargar()
      if (info?.eliminado) volverAEjemplos()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recargar, ejemplo],
  )

  const ocultar = (oculto) => {
    if (propio) actualizarMiLocal(propio.id, { oculto })
    saveFicha(idLocal, { oculto })
    recargar()
    setVersion((v) => v + 1)
  }

  const ubicar = ({ lat, lng }) => {
    actualizarMiLocal(idLocal, { lat, lng })
    /* Los locales de ejemplo no son del usuario: su punto se guarda como
       cambio de ficha, igual que ocultarlos. */
    saveFicha(idLocal, { lat, lng })
    recargar()
    setVersion((v) => v + 1)
  }

  const eliminar = async () => {
    if (propio) {
      try {
        await borrarMiLocal(propio.id)
      } catch (error) {
        setErrorServidor(
          error?.code === 'RELATED_RESOURCE_CONFLICT'
            ? 'No se puede eliminar un local que ya tiene citas. Puedes ocultarlo para que nadie lo vea.'
            : error?.message || 'No se pudo eliminar. Prueba otra vez.',
        )
        return
      }
      recargar()
      volverAEjemplos()
      setFuera({ simulado: false })
    } else {
      setFuera({ simulado: true })
    }
    window.scrollTo({ top: 0 })
  }

  if (!sincronizado) {
    return (
      <section className="negocio" aria-label="Mi Negocio" aria-busy="true">
        <PaginaEsqueleto />
      </section>
    )
  }

  /* Cuenta real sin ningún local: lo primero es crear el suyo. */
  if (hayApi && !propio && !fuera) {
    return (
      <section className="negocio" aria-label="Mi Negocio">
        <NegocioSinLocal />
      </section>
    )
  }

  if (fuera) {
    return (
      <section className="negocio" aria-label="Mi Negocio">
        <SinLocal simulado={fuera.simulado} onVolver={() => setFuera(null)} />
      </section>
    )
  }

  const cabeceraExtra = (
    <>
      {errorServidor && (
        <p className="mi-local-oculto" role="alert">
          <span>{errorServidor}</span>
          <button type="button" onClick={() => setErrorServidor(null)}>
            Entendido
          </button>
        </p>
      )}
      {!hayApi && <SwitchEjemplo activo={propio ? null : actual.id} onCambiar={elegirEjemplo} />}
      {local?.oculto && (!propio || propio.completado) && (
        <p className="mi-local-oculto" role="status">
          <EyeOff size={17} strokeWidth={2.3} aria-hidden="true" />
          <span>Tu local está oculto: nadie lo ve en Citaly.</span>
          <button type="button" onClick={() => ocultar(false)}>
            Mostrar
          </button>
        </p>
      )}
    </>
  )

  /* Va al final, antes de «Tu local en Citaly»: arriba manda la portada del
     local que se está viendo. */
  const selectorLocales = <SelectorMisLocales locales={misLocales} activo={propio?.id} onElegir={elegirPropio} />

  if (propio && propio.estado === 'revision') {
    return (
      <section className="negocio" aria-label="Mi Negocio">
        {cabeceraExtra}
        <EstadoRevision key={propio.id} local={propio} onCambio={cambioDeEstado} />
        {selectorLocales}
      </section>
    )
  }

  /* El equipo pidió cambios: qué y dónde corregirlo (017). */
  if (propio && propio.estado === 'rechazado') {
    return (
      <section className="negocio" aria-label="Mi Negocio">
        {cabeceraExtra}
        <EstadoRechazado key={propio.id} local={propio} onCambio={cambioDeEstado} />
        {selectorLocales}
      </section>
    )
  }

  if (propio && !propio.completado) {
    return (
      <section className="negocio" aria-label="Mi Negocio">
        {cabeceraExtra}
        <EstadoAprobado key={propio.id} local={propio} />
        {selectorLocales}
      </section>
    )
  }

  const clavePanel = `${idLocal}-${version}`
  return (
    <section className="negocio" aria-label="Mi Negocio">
      {tipoPanel === 'suscripcion' ? (
        <NegocioSuscripcion key={clavePanel} idLocal={idLocal} ahora={AHORA_DEMO} cabeceraExtra={cabeceraExtra} />
      ) : (
        <NegocioAgenda key={clavePanel} idLocal={idLocal} cabeceraExtra={cabeceraExtra} />
      )}
      {selectorLocales}
      {local && (
        <ZonaLocal
          key={`zona-${idLocal}`}
          local={local}
          esEjemplo={!propio}
          onOcultar={ocultar}
          onEliminar={eliminar}
          onUbicar={ubicar}
        />
      )}
    </section>
  )
}

export default MiNegocio
