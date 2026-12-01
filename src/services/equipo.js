import { hayApi, pedir, urlApi } from './api.js'

/* Panel del equipo de Citaly (backend 017). Solo existe con backend: en la
   demo no hay equipo.

   Quién entra: los superadmin (los socios) y los agente (empleados que
   revisan locales). Para usar el panel, el servidor exige en cada petición el
   rol, el código de seguridad activado (Google Authenticator o similar) y
   haber puesto el código en esta sesión hace menos de 8 horas. Si algo falta,
   responde con un código que la pantalla sabe leer:
     ADMIN_2FA_REQUERIDO          hay que activar el código
     ADMIN_VERIFICACION_REQUERIDA hay que escribir el código
   Detalle: docs/panel-seguro.md. */

export const ESTADO_FUERA = { rol: 'cliente', equipo: false }

/** { rol, equipo, dosPasos, verificado, verificadoHasta } */
export async function estadoEquipo() {
  if (!hayApi) return ESTADO_FUERA
  try {
    return (await pedir('/api/admin/estado')) ?? ESTADO_FUERA
  } catch (error) {
    if (error.status === 401) return ESTADO_FUERA
    throw error
  }
}

export const verificarCodigo = (codigo) => pedir('/api/admin/verificar', { metodo: 'POST', cuerpo: { codigo } })
export const verificarRespaldo = (codigoRespaldo) =>
  pedir('/api/admin/verificar', { metodo: 'POST', cuerpo: { codigoRespaldo } })
export const cerrarPanel = () => pedir('/api/admin/salir', { metodo: 'POST', cuerpo: {} })

export const colaRevision = () => pedir('/api/admin/locales/revision')
export const aprobarLocal = (id) => pedir(`/api/admin/locales/${encodeURIComponent(id)}/aprobar`, { metodo: 'PATCH', cuerpo: {} })
/** Pedir cambios: un mensaje y/o los datos señalados [{ campo, etiqueta, valor, nota }]. */
export const rechazarLocal = (id, motivo, senalados) =>
  pedir(`/api/admin/locales/${encodeURIComponent(id)}/rechazar`, { metodo: 'PATCH', cuerpo: { motivo, senalados } })

/** Todo lo que hay de un local y de su gente, para revisarlo. */
export const detalleLocal = (id) => pedir(`/api/admin/locales/${encodeURIComponent(id)}`)

export const listarEquipo = () => pedir('/api/admin/equipo')
export const cambiarRol = (email, rol) => pedir('/api/admin/equipo', { metodo: 'POST', cuerpo: { email, rol } })
export const resetearCodigo = (usuarioId) =>
  pedir(`/api/admin/equipo/${encodeURIComponent(usuarioId)}/resetear-codigo`, { metodo: 'POST', cuerpo: {} })

export function leerAuditoria({ antes } = {}) {
  const q = new URLSearchParams({ limite: '30' })
  if (antes) q.set('antes', antes)
  return pedir(`/api/admin/auditoria?${q}`)
}

/* ---------- Segundo factor (Better Auth, /api/auth/two-factor/*) ---------- */

const MENSAJES_2FA = {
  INVALID_CODE: 'El código no es correcto. Mira que la hora del móvil esté bien.',
  INVALID_TWO_FACTOR_COOKIE: 'Pasó demasiado tiempo. Vuelve a escribir tu correo y contraseña.',
  INVALID_BACKUP_CODE: 'Ese código de respaldo no vale o ya se usó.',
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: 'Demasiados intentos. Vuelve a escribir tu correo y contraseña.',
  ACCOUNT_TEMPORARILY_LOCKED: 'Demasiados códigos mal. Espera 15 minutos.',
  INVALID_PASSWORD: 'La contraseña no es correcta.',
  TOO_MANY_REQUESTS: 'Demasiados intentos. Espera unos minutos.',
}

async function pedirAuth2fa(ruta, cuerpo) {
  let respuesta
  try {
    respuesta = await fetch(urlApi(`/api/auth/two-factor${ruta}`), {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo ?? {}),
    })
  } catch {
    throw Object.assign(new Error('No hay conexión con Citaly. Revisa tu internet y prueba otra vez.'), { code: 'SIN_CONEXION' })
  }
  const json = await respuesta.json().catch(() => null)
  if (!respuesta.ok) {
    const code = json?.code ?? (respuesta.status === 429 ? 'TOO_MANY_REQUESTS' : 'HTTP_ERROR')
    const message = MENSAJES_2FA[code] ?? json?.message ?? 'No se pudo completar. Inténtalo de nuevo.'
    throw Object.assign(new Error(message), { code, status: respuesta.status })
  }
  return json
}

/** Paso 1 de activar: con la contraseña. Devuelve { totpURI, backupCodes }. */
export const empezarActivacion = (contrasena) => pedirAuth2fa('/enable', { password: contrasena })

/** Paso 2: el primer código de la app. Desde aquí, el código queda activo. */
export const confirmarActivacion = (codigo) => pedirAuth2fa('/verify-totp', { code: codigo })

/** Códigos de respaldo nuevos (los viejos dejan de valer). Con el panel abierto. */
export const nuevosCodigosRespaldo = (contrasena) => pedirAuth2fa('/generate-backup-codes', { password: contrasena })

/** Al entrar con contraseña, si la cuenta tiene código (ver Auth.jsx). */
export const entrarConCodigo = (codigo) => pedirAuth2fa('/verify-totp', { code: codigo })
export const entrarConRespaldo = (codigo) => pedirAuth2fa('/verify-backup-code', { code: codigo })

/* El secreto del QR, en grupos de 4, por si no se puede escanear. */
export function secretoLegible(totpURI) {
  try {
    const secreto = new URL(totpURI).searchParams.get('secret') ?? ''
    return secreto.replace(/(.{4})/g, '$1 ').trim()
  } catch {
    return ''
  }
}

export const ETIQUETAS_ACCION = {
  panel_entrada: 'Abrió el panel',
  entrada_con_codigo: 'Entró con su código',
  codigo_activado: 'Activó su código',
  codigo_fallido: 'Código incorrecto',
  codigo_reseteado: 'Código reseteado',
  local_aprobado: 'Aprobó un local',
  local_rechazado: 'Rechazó un local',
  rol_cambiado: 'Cambió un rol',
}
