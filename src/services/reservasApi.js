import { addDays, format } from 'date-fns'
import { pedir } from './api.js'

/* Reservar contra el backend:

     GET  /api/local/:id/horas-ocupadas?desde=&hasta=   horas ya tomadas (sin datos de nadie)
     POST /api/citas/servicios                          { local_id, fecha, horario, serviciosIds }
     GET  /api/local/:id/mesas-ocupadas?desde=&hasta=   mesas cogidas por turno (015)
     POST /api/citas/mesa                               { local_id, fecha, horario, personas, mesaIds }

   Las suscripciones todavía no tienen ruta en el backend: siguen
   guardándose en este navegador (ver docs/backend-auth-cambios.md). */

const DIAS_AGENDA = 60

/** Horas tomadas, con la forma de cita que entiende useReserva (horasYaReservadas). */
export async function horasOcupadasApi(localId, hoy = new Date()) {
  const desde = format(hoy, 'yyyy-MM-dd')
  const hasta = format(addDays(hoy, DIAS_AGENDA), 'yyyy-MM-dd')
  const filas = await pedir(
    `/api/local/${encodeURIComponent(localId)}/horas-ocupadas?desde=${desde}&hasta=${hasta}`,
  )
  return (Array.isArray(filas) ? filas : []).map((f, i) => ({
    id: `ocupada-${i}`,
    localId,
    fecha: f.fecha,
    horario: f.horario,
    estadoReserva: 0,
  }))
}

/* `referencias`: ids de fotos del catálogo («Lo quiero así», docs/catalogo.md §3).
   🛠️ BACKEND pendiente: hoy el servidor lo ignora sin fallar; cuando exista
   la 020, lo valida (mismo local, visible, máximo 1) y lo guarda en
   cita_referencias. */
export const reservarServiciosApi = ({ localId, fecha, horario, serviciosIds, referencias }) =>
  pedir('/api/citas/servicios', {
    metodo: 'POST',
    cuerpo: { local_id: localId, fecha, horario, serviciosIds, ...(referencias?.length ? { referencias } : {}) },
  })

/**
 * Cómo va cada turno, con la forma de reserva que lee plano/reserva.js
 * (simularTurno): una "reserva" con las mesas ya dadas y sus personas, y una
 * por cada grupo que aún espera mesa (018: `personas` y `esperando`). Sin
 * datos de nadie.
 */
export async function mesasOcupadasApi(localId, hoy = new Date()) {
  const desde = format(hoy, 'yyyy-MM-dd')
  const hasta = format(addDays(hoy, DIAS_AGENDA), 'yyyy-MM-dd')
  const filas = await pedir(
    `/api/local/${encodeURIComponent(localId)}/mesas-ocupadas?desde=${desde}&hasta=${hasta}`,
  )
  const lista = []
  ;(Array.isArray(filas) ? filas : []).forEach((f, i) => {
    const esperando = Array.isArray(f.esperando) ? f.esperando.map(Number).filter((n) => n > 0) : []
    const enEspera = esperando.reduce((t, n) => t + n, 0)
    lista.push({
      id: `mesas-${i}`,
      localId,
      fecha: f.fecha,
      horario: f.horario,
      mesaIds: Array.isArray(f.mesas) ? f.mesas : [],
      personas: Math.max(0, (Number(f.personas) || 0) - enEspera),
      estadoReserva: 1,
    })
    esperando.forEach((n, k) =>
      lista.push({ id: `espera-${i}-${k}`, localId, fecha: f.fecha, horario: f.horario, mesaIds: [], personas: n, estadoReserva: 0 }),
    )
  })
  return lista
}

/** Reservar mesa: el cliente no elige mesa (desde la 018). La da el local. */
export const reservarMesaApi = ({ localId, fecha, horario, personas, preferencias, notas }) =>
  pedir('/api/citas/mesa', {
    metodo: 'POST',
    cuerpo: { local_id: localId, fecha, horario, personas, preferencias, notas_cliente: notas },
  })
