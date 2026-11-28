import { pedir } from './api.js'

/* Suscripciones contra el backend (016). Antes vivían solo en el navegador:
   el dueño veía socios de ejemplo y las solicitudes de los clientes no le
   llegaban nunca. Los socios del servidor ya vienen con la forma que usa el
   panel (src/utils/socios.js): { id, nombre, telefono, planId, turno,
   propuesta, estado, desde, proximoPago, pagos }. */

const enc = encodeURIComponent

/* ── El local ── */
export const cargarSociosApi = (localId) => pedir(`/api/suscripciones/local/${enc(localId)}`)

export const apuntarSocioApi = (localId, socio) =>
  pedir(`/api/suscripciones/local/${enc(localId)}/socios`, {
    metodo: 'POST',
    cuerpo: {
      nombre: socio.nombre,
      telefono: socio.telefono || null,
      planId: socio.planId,
      turnoId: socio.turno ?? null,
      desde: socio.desde,
      proximoPago: socio.proximoPago,
    },
  })

/** accion: aceptar | rechazar | baja | turno | proponer | fecha | plan | datos */
export const cambiarSocioApi = (localId, socioId, accion, datos = {}) =>
  pedir(`/api/suscripciones/${enc(socioId)}/local/${enc(localId)}`, { metodo: 'PATCH', cuerpo: { accion, ...datos } })

export const cobrarSocioApi = (localId, socioId, { monto, recargo }) =>
  pedir(`/api/suscripciones/${enc(socioId)}/local/${enc(localId)}/cobros`, { metodo: 'POST', cuerpo: { monto, recargo } })

/* ── El cliente ── */
export const pedirSuscripcionApi = (localId, { planId, turnoId, turnoTexto }) =>
  pedir(`/api/suscripciones/local/${enc(localId)}`, { metodo: 'POST', cuerpo: { planId, turnoId, turnoTexto } })

export const misSuscripcionesApi = () => pedir('/api/suscripciones/mias')

/** accion: aceptarPropuesta | olvidarAviso | baja */
export const cambiarMiSuscripcionApi = (socioId, accion) =>
  pedir(`/api/suscripciones/${enc(socioId)}/mia`, { metodo: 'PATCH', cuerpo: { accion } })
