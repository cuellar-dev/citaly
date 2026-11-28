import { proximaAperturaFecha } from '../utils/descubre.js'
import { hayApi, pedir } from './api.js'
import { idUsuarioActual } from './sesion.js'

/* «Avísame cuando abra». Se guarda en este navegador la próxima hora de
   apertura del local (para pintar el botón al momento) y:

     · sin backend (demo): cuando llega la hora, aparece un aviso normal en
       Notificaciones (y en la campana), solo en este navegador;
     · con backend (015): también se pide al servidor
       (POST/DELETE /api/avisos-apertura/:localId). El servidor calcula cuándo
       abre y su tarea de cada minuto manda el aviso «abre_local», que llega
       en cualquier dispositivo; por eso aquí ya no se fabrica el aviso.
       sincronizarAvisosApertura() rehace la copia con lo del servidor. */

const CLAVE = 'citaly_avisos_apertura'
export const AVISOS_APERTURA_EVENTO = 'citaly:avisos-apertura'
/* Un aviso ya disparado se queda una semana en la lista y luego se olvida. */
const CADUCA_MS = 7 * 24 * 60 * 60 * 1000

function leer() {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE))
    return Array.isArray(lista) ? lista : []
  } catch {
    return []
  }
}

function guardar(lista) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lista))
  } catch {
    /* Sin storage: el aviso no se guarda, nada más. */
  }
  window.dispatchEvent(new Event(AVISOS_APERTURA_EVENTO))
  /* La campana y la página de avisos escuchan este. */
  window.dispatchEvent(new Event('citaly:notis'))
  programar()
}

/** ¿Hay un aviso pendiente (aún sin disparar) para este local? */
export function tieneAvisoApertura(localId, ahora = new Date()) {
  return leer().some((a) => a.localId === String(localId) && new Date(a.abreEn) > ahora)
}

/** Apunta el aviso. Devuelve la fecha en que llegará, o null si no se sabe cuándo abre. */
export function pedirAvisoApertura(local, ahora = new Date()) {
  const abreEn = proximaAperturaFecha(local, ahora)
  if (!abreEn) return null
  const id = String(local.id)
  const lista = leer().filter((a) => a.localId !== id || new Date(a.abreEn) <= ahora)
  lista.push({ localId: id, nombre: local.localName, abreEn: abreEn.toISOString(), pedidoEn: ahora.toISOString() })
  guardar(lista)
  if (conServidor()) {
    pedir(`/api/avisos-apertura/${encodeURIComponent(id)}`, { metodo: 'POST' })
      /* La hora buena es la del servidor (con el horario guardado allí). */
      .then((aviso) => aviso?.abre_en && sustituir(id, { abreEn: new Date(aviso.abre_en).toISOString() }))
      /* El servidor no lo acepta (p. ej. ya abrió): fuera también de aquí. */
      .catch(() => guardar(leer().filter((a) => a.localId !== id || new Date(a.abreEn) <= new Date())))
  }
  return abreEn
}

export function quitarAvisoApertura(localId, ahora = new Date()) {
  guardar(leer().filter((a) => a.localId !== String(localId) || new Date(a.abreEn) <= ahora))
  if (conServidor()) {
    pedir(`/api/avisos-apertura/${encodeURIComponent(String(localId))}`, { metodo: 'DELETE' }).catch(() => {})
  }
}

const conServidor = () => hayApi && Boolean(idUsuarioActual())

function sustituir(localId, cambios) {
  guardar(leer().map((a) => (a.localId === localId && !a.avisado ? { ...a, ...cambios } : a)))
}

/** Con backend: la copia de este navegador pasa a ser la lista del servidor. */
export async function sincronizarAvisosApertura() {
  if (!conServidor()) return
  const filas = await pedir('/api/avisos-apertura')
  if (!Array.isArray(filas)) return
  guardar(
    filas.map((a) => ({
      localId: String(a.local_id),
      nombre: a.local_nombre,
      abreEn: new Date(a.abre_en).toISOString(),
      pedidoEn: a.creado_en,
      avisado: Boolean(a.avisado_en),
    })),
  )
}

/** Los avisos que ya tocaron, con la forma que pinta FilaNoti. Con backend
 *  los manda el servidor (tipo abre_local), así que aquí no se fabrican. */
export function notisApertura(ahora = new Date()) {
  if (hayApi) return []
  return leer()
    .filter((a) => {
      const t = new Date(a.abreEn).getTime()
      return t <= ahora.getTime() && ahora.getTime() - t < CADUCA_MS
    })
    .map((a) => ({
      id: `abre-${a.localId}-${a.abreEn}`,
      ambito: 'personal',
      tipo: 'abre',
      titulo: `${a.nombre} ya está abierto`,
      texto: 'Nos pediste que te avisáramos. Si te apetece, ya puedes ir o reservar.',
      creadaEn: a.abreEn,
      enlace: `/local/${a.localId}`,
      accion: 'Ver el local',
    }))
}

/* Si la app sigue abierta cuando llega la hora, la campana se entera al
   momento (setTimeout no aguanta más de ~24 días; con un día basta). */
let temporizador = null
function programar() {
  clearTimeout(temporizador)
  const ahora = Date.now()
  const proxima = leer()
    .map((a) => new Date(a.abreEn).getTime())
    .filter((t) => t > ahora)
    .sort((a, b) => a - b)[0]
  if (!proxima || proxima - ahora > 24 * 60 * 60 * 1000) return
  temporizador = setTimeout(() => {
    window.dispatchEvent(new Event('citaly:notis'))
    window.dispatchEvent(new Event(AVISOS_APERTURA_EVENTO))
    programar()
  }, proxima - ahora + 1000)
}

if (typeof window !== 'undefined') programar()
