import { getCitas, saveCitas } from './storage.js'
import { CANCELADA, POR_TI } from '../utils/estadosCita.js'
import { planoDeLocal } from '../plano/local.js'
import { mesasDe, zonaDe } from '../plano/modelo.js'

/* Solo para la demo (sin backend). Las reservas de mesa que hace el cliente
   en este navegador viven en "mis citas"; la agenda del dueño es otra lista.
   Este puente las junta para probar el camino entero: reservar sin mesa →
   Mi Negocio la ve, le da mesa → Mis citas recibe «Tu mesa». Con backend no
   se usa: la cita es la misma fila para los dos. */

const gente = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`

/** Las reservas de mesa de este navegador en ese local, con la forma de la agenda del dueño. */
export function reservasPropiasDelLocal(local) {
  return getCitas()
    .filter((c) => c.localId === local.id && c.esLugar && !c.deDemoNegocio)
    .map((c) => {
      const ids = c.mesa?.ids ?? (c.mesa?.id ? [c.mesa.id] : [])
      return {
        id: c.id,
        propiaDemo: true,
        esLugar: true,
        fecha: c.fecha,
        horario: c.horario,
        cliente: 'Tú (reserva de prueba)',
        personas: c.personas ?? 1,
        mesaIds: ids.length ? ids : undefined,
        preferencias: c.preferencias ?? [],
        notas: c.notas ?? undefined,
        linea: ids.length ? `${c.mesa.codigo} · ${gente(c.personas ?? 1)}` : `${gente(c.personas ?? 1)} · espera mesa`,
        duracion: Number(local.intervaloMinutos) || 60,
        precio: c.precioReserva ?? 0,
        estimado: c.precioReserva || c.consumoMinimo || 0,
        estadoReserva: c.estadoReserva ?? 0,
        canceladaPor: c.canceladaPor,
        creadaEn: c.creadaEn,
      }
    })
}

/** Datos de la mesa (o mesas) tal como los guarda la cita del cliente. */
export function mesaParaCita(local, mesaIds) {
  const plano = planoDeLocal(local)
  const porId = new Map(mesasDe(plano).map((m) => [m.id, m]))
  const mesas = mesaIds.map((id) => porId.get(id)).filter(Boolean)
  if (!mesas.length) return null
  return {
    id: mesas[0].id,
    ids: mesas.length > 1 ? mesas.map((m) => m.id) : undefined,
    codigo: mesas.map((m) => m.nombre).join(' + '),
    capacidad: mesas.reduce((t, m) => t + m.cap.normal, 0),
    ubicacion: zonaDe(plano, mesas[0]) || mesas[0].nota || null,
  }
}

/** El dueño dio mesa: la cita del cliente pasa a «Por ti» con su mesa. */
export function darMesaDemo(local, citaId, mesaIds) {
  const mesa = mesaParaCita(local, mesaIds)
  if (!mesa) return
  saveCitas(
    getCitas().map((c) =>
      c.id === citaId ? { ...c, mesa, estadoReserva: POR_TI, mesaDadaEn: new Date().toISOString() } : c,
    ),
  )
}

/** El dueño la rechazó. */
export function rechazarMesaDemo(citaId) {
  saveCitas(
    getCitas().map((c) =>
      c.id === citaId ? { ...c, estadoReserva: CANCELADA, canceladaPor: 'local', canceladaEn: new Date().toISOString() } : c,
    ),
  )
}
