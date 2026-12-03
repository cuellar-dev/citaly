import { catalogo } from '../data/cargaDemo.js'
import { hayApi } from './api.js'
import { cargarLocalApi, cargarOpinionesApi } from './localesApi.js'
import { getFichas } from './storage.js'
import { getLocalPropioPorId, getLocalesPublicados } from './misLocales.js'

/* Las fichas guardadas antes podían traer `profesionales`: ya no existen, se ignoran. */
function conCambios(local, fichas) {
  if (!fichas[local.id]) return local
  // eslint-disable-next-line no-unused-vars
  const { profesionales, ...cambios } = fichas[local.id]
  return { ...local, ...cambios }
}

/* Los locales de demo, con opiniones y estrellas variadas. Llegan en un trozo
   aparte (data/cargaDemo.js); mientras no han llegado, la lista está vacía. */
const baseDemo = () => catalogo()

/* ---------- Locales que llegan del backend ----------
   Con VITE_API_URL, la ficha de un local se pide al servidor (cargarLocal) y
   se guarda aquí, para que las funciones síncronas de abajo la encuentren.

   02-12-2026 (docs/web-al-100.md): antes, si el local existía también en la
   demo, la demo rellenaba lo que el servidor no traía (opiniones de ejemplo,
   fotos, descripción, mesas, servicios). Con locales reales eso enseñaba
   OPINIONES INVENTADAS. Ahora manda solo el servidor: un hueco es un hueco y
   se ven los estados vacíos que ya existen (sin opiniones, sin fotos). */
const remotos = new Map()

export function recordarLocal(local) {
  if (!local?.id) return
  remotos.set(local.id, local)
}

/* Resúmenes del servidor (feed de Descubre y GET /api/descubre/buscar): lo
   justo para pintar una tarjeta. Se guardan aparte de las fichas completas
   para que getLocalById no devuelva medio local a la ficha; sí entran en
   getAllLocales, que es lo que usan las listas (Sección de Descubre, alta de
   local, favoritos del perfil). */
const resumenes = new Map()

export function recordarResumenes(lista) {
  ;(lista ?? []).forEach((l) => l?.id && resumenes.set(l.id, l))
}

/** La ficha si ya se abrió; si no, el resumen; si no, null. */
export const getResumenLocal = (id) => remotos.get(id) ?? resumenes.get(id) ?? null

/** Pide la ficha al servidor. Sin backend, la de la demo. */
export async function cargarLocal(id) {
  if (!hayApi) return getLocalById(id)
  const local = await cargarLocalApi(id)
  /* Si las opiniones fallan (un corte, el servidor lento) no es lo mismo que
     «nadie ha opinado»: se reintenta una vez y, si sigue fallando, se conservan
     las que ya se tenían. Sin opiniones, la lista queda vacía (nunca las de
     la demo: ver arriba). */
  let opiniones = null
  for (let intento = 0; intento < 2 && opiniones === null; intento++) {
    opiniones = await cargarOpinionesApi(id).catch(() => null)
  }
  if (opiniones === null) {
    const previas = remotos.get(id)?.comentarios
    recordarLocal({ ...local, comentarios: previas?.length ? previas : (local.comentarios ?? []) })
  } else {
    recordarLocal({ ...local, comentarios: opiniones })
  }
  return remotos.get(id)
}

/* Los ocultos (por su dueño) no salen en Descubre ni en la búsqueda. Los
   locales que crean los usuarios entran cuando están aprobados y completos. */
export function getAllLocales() {
  const fichas = getFichas()
  const vistos = new Set()
  const todos = []
  const meter = (local) => {
    if (!local || vistos.has(local.id)) return
    vistos.add(local.id)
    todos.push(local)
  }
  baseDemo().forEach((l) => meter(remotos.get(l.id) ?? l))
  remotos.forEach((l) => {
    if (l.estado === 'aprobado' && l.completado !== false) meter(l)
  })
  /* Los resúmenes ya vienen filtrados por el servidor (solo públicos). */
  resumenes.forEach(meter)
  getLocalesPublicados().forEach(meter)
  return todos.map((local) => conCambios(local, fichas)).filter((local) => !local.oculto)
}

export function getLocalById(id) {
  const local = remotos.get(id) ?? baseDemo().find((l) => l.id === id) ?? getLocalPropioPorId(id)
  return local ? conCambios(local, getFichas()) : null
}
