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

export const reservarServiciosApi = ({ localId, fecha, horario, serviciosIds }) =>
  pedir('/api/citas/servicios', {
    metodo: 'POST',
    cuerpo: { local_id: localId, fecha, horario, serviciosIds },
  })

/** Mesas cogidas, con la forma de reserva que lee plano/reserva.js (mesasOcupadas). */
export async function mesasOcupadasApi(localId, hoy = new Date()) {
  const desde = format(hoy, 'yyyy-MM-dd')
  const hasta = format(addDays(hoy, DIAS_AGENDA), 'yyyy-MM-dd')
  const filas = await pedir(
    `/api/local/${encodeURIComponent(localId)}/mesas-ocupadas?desde=${desde}&hasta=${hasta}`,
  )
  return (Array.isArray(filas) ? filas : []).map((f, i) => ({
    id: `mesas-${i}`,
    localId,
    fecha: f.fecha,
    horario: f.horario,
    mesaIds: Array.isArray(f.mesas) ? f.mesas : [],
    estadoReserva: 0,
  }))
}

export const reservarMesaApi = ({ localId, fecha, horario, personas, mesaIds, notas }) =>
  pedir('/api/citas/mesa', {
    metodo: 'POST',
    cuerpo: { local_id: localId, fecha, horario, personas, mesaIds, notas_cliente: notas },
  })
