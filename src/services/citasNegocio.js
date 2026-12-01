import { pedir } from './api.js'

/* Las citas de un local para su dueño (Mi Negocio), contra el backend:

     GET   /api/citas/local/:localId?page=          de 10 en 10, más recientes primero
     PATCH /api/citas/:id/local/:localId/confirmar  { nuevoEstado: 1 }  aceptar → «Por ti»
     PATCH /api/citas/:id/local/:localId/cancelar   rechazar

   «Mover la hora» (en el backend desde el 27-11-2026, migración 014):
     PATCH  /api/citas/:id/local/:localId/proponer-hora  { fecha, horario }  → estado 4
     DELETE /api/citas/:id/local/:localId/proponer-hora  retirar → vuelve a 0 (15 min de nuevo)

   La forma de salida es la de data/citasNegocioDemo.js, la que pintan
   CitaDueno y el resumen del día. */

const PAGINAS_MAX = 30

/* La hora propuesta por el local (estado 4) y, tras aceptarla, la que había
   antes. Igual para la vista del dueño y la del cliente. */
export function camposDeHoraMovida(r) {
  const campos = {}
  if (r.propuesta_fecha) {
    campos.propuesta = {
      fecha: String(r.propuesta_fecha).slice(0, 10),
      horario: String(r.propuesta_horario ?? '').slice(0, 5),
      en: r.propuesta_en ?? null,
      vence: r.propuesta_vence ?? null,
    }
  }
  if (r.hora_anterior_fecha) {
    campos.horaAnterior = {
      fecha: String(r.hora_anterior_fecha).slice(0, 10),
      horario: String(r.hora_anterior_horario ?? '').slice(0, 5),
    }
  }
  return campos
}

export function adaptarCitaNegocio(r) {
  const servicios = Array.isArray(r.servicios) ? r.servicios : []
  return {
    id: r.id,
    fecha: String(r.fecha ?? '').slice(0, 10),
    horario: String(r.horario ?? '').slice(0, 5),
    esLugar: r.tipo === 'con-lugar',
    creadaEn: r.creada_en ?? null,
    cliente: r.cliente_nombre || 'Cliente de Citaly',
    foto: r.cliente_foto ?? null,
    /* Reservas de mesa (015): «Mesa 2 + Mesa 3» con las mesas que vienen del servidor. */
    linea:
      servicios.map((s) => s.nombre).join(' + ') ||
      (Array.isArray(r.mesas) && r.mesas.length ? r.mesas.map((m) => m.nombre).join(' + ') : null) ||
      (r.tipo === 'con-lugar' ? 'Mesa' : 'Cita'),
    duracion: Number(r.demora_minutos) || servicios.reduce((t, s) => t + (Number(s.duracion_minutos) || 0), 0) || 30,
    precio: Number(r.precio_total) || 0,
    personas: r.personas ?? undefined,
    /* Mesas que ya tiene (id = pieza del plano). Vacío: espera que el local le dé mesa (018). */
    mesaIds: Array.isArray(r.mesas) ? r.mesas.map((m) => m.id).filter(Boolean) : undefined,
    preferencias: Array.isArray(r.preferencias) ? r.preferencias : undefined,
    notas: r.notas_cliente ?? undefined,
    estadoReserva: Number(r.estado_reserva ?? 0),
    canceladaPor: r.cancelada_por ?? undefined,
    ...camposDeHoraMovida(r),
    asistio: r.asistio ?? undefined,
    /* Cliente express (016): lo apuntó el local; trae su teléfono. */
    express: Boolean(r.express) || undefined,
    telefono: r.cliente_telefono ?? undefined,
    deApi: true,
  }
}

export async function cargarCitasDelLocal(localId) {
  const todas = []
  for (let pagina = 1; pagina <= PAGINAS_MAX; pagina++) {
    const filas = await pedir(`/api/citas/local/${encodeURIComponent(localId)}?page=${pagina}`)
    const lista = Array.isArray(filas) ? filas : []
    todas.push(...lista)
    if (lista.length < 10) break
  }
  return todas.map(adaptarCitaNegocio)
}

export const aceptarCitaApi = (localId, citaId) =>
  pedir(`/api/citas/${encodeURIComponent(citaId)}/local/${encodeURIComponent(localId)}/confirmar`, {
    metodo: 'PATCH',
    cuerpo: { nuevoEstado: 1 },
  })

/** Mesas (018): aceptar Y dar la mesa a la vez. No tiene vuelta atrás. */
export const asignarMesaApi = (localId, citaId, mesaIds) =>
  pedir(`/api/citas/${encodeURIComponent(citaId)}/local/${encodeURIComponent(localId)}/confirmar`, {
    metodo: 'PATCH',
    cuerpo: { nuevoEstado: 1, mesaIds },
  })

export const rechazarCitaApi = (localId, citaId) =>
  pedir(`/api/citas/${encodeURIComponent(citaId)}/local/${encodeURIComponent(localId)}/cancelar`, {
    metodo: 'PATCH',
  })

const rutaPropuesta = (localId, citaId) =>
  `/api/citas/${encodeURIComponent(citaId)}/local/${encodeURIComponent(localId)}/proponer-hora`

export const proponerHoraApi = (localId, citaId, { fecha, horario }) =>
  pedir(rutaPropuesta(localId, citaId), { metodo: 'PATCH', cuerpo: { fecha, horario } })

export const retirarPropuestaApi = (localId, citaId) => pedir(rutaPropuesta(localId, citaId), { metodo: 'DELETE' })

/* ─── Panel del dueño, segunda parte (backend 016) ─────────────────────── */

/** Cliente express: llega sin reserva y ocupa su turno de hoy de verdad. */
export const crearExpressApi = (localId, { horario, cliente, telefono, servicioId, mesaId, personas }) =>
  pedir(`/api/citas/local/${encodeURIComponent(localId)}/express`, {
    metodo: 'POST',
    cuerpo: {
      horario,
      cliente_nombre: cliente,
      cliente_telefono: telefono || null,
      serviciosIds: servicioId ? [servicioId] : [],
      mesaIds: mesaId ? [mesaId] : undefined,
      personas,
    },
  })

/** Días libres: los de hoy en adelante, cerrar y volver a abrir. */
export const cargarDiasLibresApi = (localId) => pedir(`/api/local/${encodeURIComponent(localId)}/bloqueos`)
export const cerrarDiasApi = (localId, datos) =>
  pedir(`/api/local/${encodeURIComponent(localId)}/bloqueos`, { metodo: 'POST', cuerpo: datos })
export const abrirDiasApi = (localId, grupo) =>
  pedir(`/api/local/${encodeURIComponent(localId)}/bloqueos/${encodeURIComponent(grupo)}`, { metodo: 'DELETE' })

/** «Esta semana te vieron N personas». */
export const cargarEstadisticasApi = (localId) => pedir(`/api/local/${encodeURIComponent(localId)}/estadisticas`)
