import { mesasDe } from './modelo.js'

/* Qué puede reservar un grupo en un plano, a una hora concreta.

   El cliente solo dice cuántos van. Los rangos de cada mesa (mínimo, normal
   y apretada) los sabe el dueño; el cliente nunca los ve. El orden es el
   acordado, y solo se enseña el primer nivel que tenga algo:

     1. comoda    una mesa sola donde caben cómodos (mínimo ≤ grupo ≤ normal)
     2. apretada  una mesa sola, apretándose (normal < grupo ≤ apretada)
     3. juntas    mesas que el dueño marcó como unibles, todas libres

   Si no hay nada, esa hora no tiene sitio para ese grupo (y la agenda la
   marca así). Ya no existe la "reserva de grupo a cuadrar en el local":
   lo que antes se cuadraba en la puerta, ahora son mesas juntas elegidas. */

export const NIVELES = ['comoda', 'apretada', 'juntas']

const reservable = (m, ocupadas) => m.online && !ocupadas.has(m.id)

/**
 * @param {object} plano
 * @param {number} personas
 * @param {Set<string>} ocupadas  ids de mesas cogidas a esa hora
 * @returns {{ nivel: string | null, mesas: string[], juntas: object[] }}
 */
export function opcionesParaGrupo(plano, personas, ocupadas = new Set()) {
  if (!personas) return { nivel: null, mesas: [], juntas: [] }
  const mesas = mesasDe(plano)

  const comodas = mesas.filter((m) => reservable(m, ocupadas) && m.cap.min <= personas && personas <= m.cap.normal)
  if (comodas.length) return { nivel: 'comoda', mesas: comodas.map((m) => m.id), juntas: [] }

  const apretadas = mesas.filter(
    (m) => reservable(m, ocupadas) && m.cap.max != null && m.cap.normal < personas && personas <= m.cap.max,
  )
  if (apretadas.length) return { nivel: 'apretada', mesas: apretadas.map((m) => m.id), juntas: [] }

  const porId = new Map(mesas.map((m) => [m.id, m]))
  const juntas = plano.juntas.filter(
    (j) =>
      j.mesas.every((id) => porId.get(id) && reservable(porId.get(id), ocupadas)) &&
      j.cap.min <= personas &&
      personas <= (j.cap.max ?? j.cap.normal),
  )
  if (juntas.length) {
    /* Primero las que van más justas: no se gasta una fila de 4 mesas en 5 personas. */
    juntas.sort((a, b) => a.cap.normal - b.cap.normal || a.mesas.length - b.mesas.length)
    return { nivel: 'juntas', mesas: [...new Set(juntas.flatMap((j) => j.mesas))], juntas }
  }

  return { nivel: null, mesas: [], juntas: [] }
}

/** El grupo más grande que se puede reservar en el plano (mesas solas o juntas). */
export function maxPersonas(plano) {
  const mesas = mesasDe(plano).filter((m) => m.online)
  const porId = new Map(mesas.map((m) => [m.id, m]))
  const tope = Math.max(
    1,
    ...mesas.map((m) => m.cap.max ?? m.cap.normal),
    ...plano.juntas.filter((j) => j.mesas.every((id) => porId.has(id))).map((j) => j.cap.max ?? j.cap.normal),
  )
  return Math.min(tope, 40)
}

/**
 * Estado de cada mesa para pintarla, según las opciones del grupo.
 * Sin grupo todavía: todas libres (el plano va apagado de todas formas).
 */
export function estadosMesas(plano, opciones, ocupadas = new Set(), conGrupo = true) {
  const sirven = new Set(opciones.mesas)
  const estados = new Map()
  for (const m of mesasDe(plano)) {
    if (!m.online) estados.set(m.id, 'local')
    else if (ocupadas.has(m.id)) estados.set(m.id, 'ocupada')
    else if (!conGrupo) estados.set(m.id, 'libre')
    else if (sirven.has(m.id)) estados.set(m.id, opciones.nivel === 'juntas' ? 'opcion' : 'libre')
    else estados.set(m.id, 'nocabe')
  }
  return estados
}

/** Ids de mesa que ocupa una reserva (una mesa, o varias si van juntas). */
export function mesasDeReserva(r) {
  if (Array.isArray(r?.mesaIds) && r.mesaIds.length) return r.mesaIds
  if (Array.isArray(r?.mesa?.ids) && r.mesa.ids.length) return r.mesa.ids
  const id = r?.mesaId ?? r?.mesa?.id
  return id ? [id] : []
}

/**
 * Mesas cogidas en una fecha y hora. Junta las reservas del local (hoy, las
 * de demo; con backend, GET /api/local/:id/mesas-ocupadas) y las del propio
 * usuario en ese local.
 */
export function mesasOcupadas(reservas, fecha, horario) {
  const cogidas = new Set()
  for (const r of reservas) {
    if (r.fecha !== fecha || r.horario !== horario || r.estadoReserva === 3) continue
    for (const id of mesasDeReserva(r)) cogidas.add(id)
  }
  return cogidas
}

/* =====================================================================
   El dueño da la mesa (desde el 01-12-2026)

   El cliente ya no elige mesa: dice cuántos van y a qué hora. El local
   acepta y le da mesa a la vez (o lo hace Citaly solo, si el dueño lo
   activó y el caso lo permite). Lo de abajo lo usan el front y el servidor
   (copiado en Utils/planoReserva.js del backend).

   Casos, mirando la mesa (o mesas) que se le da al grupo:
     justa   el grupo es justo lo cómodo de la mesa            (4 en una de 4)
     menos   menos que lo cómodo, pero llega al mínimo          (3 en una de 4)
     mas     más que lo cómodo, sin pasar de «apretados»        (5 en una de 4 que admite 6)
     bajo    menos que el mínimo de la mesa                     (1 en una de mínimo 2)
     juntas  hay que unir mesas: SIEMPRE lo decide una persona
   ===================================================================== */

export const CASOS = ['justa', 'menos', 'mas', 'bajo', 'juntas']
const ORDEN_CASO = { justa: 0, menos: 1, mas: 2, bajo: 3, juntas: 4 }

/** Antelación mínima para reservar mesa: así el local tiene tiempo de darla. */
export const ANTELACION_MESA_MIN = 120
/** El dueño tiene hasta 1 h antes de la reserva para dar la mesa. */
export const PLAZO_ASIGNAR_MIN = 60
/** Cuándo se le avisa fuerte de que se le acaba el plazo. */
export const AVISO_PLAZO_MIN = 30

/** Lo que cabe: cap de una mesa o de unas juntas. */
const capDe = (x) => ({ min: x.cap.min, normal: x.cap.normal, max: x.cap.max ?? x.cap.normal })

/** Caso de un grupo en una mesa sola (o en unas juntas). */
export function casoDe(plano, personas, mesaIds) {
  if (!mesaIds?.length || !personas) return null
  if (mesaIds.length > 1) return 'juntas'
  const mesa = mesasDe(plano).find((m) => m.id === mesaIds[0])
  if (!mesa) return null
  const c = capDe(mesa)
  if (personas === c.normal) return 'justa'
  if (personas < c.min) return 'bajo'
  if (personas < c.normal) return 'menos'
  if (personas <= c.max) return 'mas'
  return null
}

/**
 * Todas las mesas (o juntas) que le podría dar el dueño a un grupo a esa
 * hora, de mejor a peor. El dueño puede usar también las «solo en el
 * local» (para eso son suyas), pero Citaly nunca las coge sola.
 *   [{ ids, caso, cap, sobra, coincide }]
 */
export function opcionesParaDueno(plano, personas, ocupadas = new Set(), { preferencias = [], conLocal = true } = {}) {
  if (!personas) return []
  const mesas = mesasDe(plano)
  const porId = new Map(mesas.map((m) => [m.id, m]))
  const libre = (m) => m && !ocupadas.has(m.id) && (conLocal || m.online)
  const coincidencias = (lista) => preferencias.filter((p) => lista.some((m) => m.rasgos?.includes(p))).length
  const lista = []

  for (const m of mesas) {
    if (!libre(m)) continue
    const caso = casoDe(plano, personas, [m.id])
    if (!caso) continue
    lista.push({ ids: [m.id], caso, cap: capDe(m), sobra: Math.abs(m.cap.normal - personas), coincide: coincidencias([m]), online: m.online })
  }
  for (const j of plano.juntas ?? []) {
    const suyas = j.mesas.map((id) => porId.get(id))
    if (!suyas.every(libre)) continue
    const c = capDe(j)
    if (personas > c.max) continue
    /* Unir mesas para un grupo que cabe en una sola no tiene sentido. */
    if (personas < c.min && suyas.some((m) => personas <= (m.cap.max ?? m.cap.normal))) continue
    lista.push({ ids: [...j.mesas], caso: 'juntas', cap: c, sobra: Math.abs(c.normal - personas), coincide: coincidencias(suyas), online: suyas.every((m) => m.online), junta: j.id })
  }

  return lista.sort(
    (a, b) =>
      ORDEN_CASO[a.caso] - ORDEN_CASO[b.caso] ||
      b.coincide - a.coincide ||
      Number(b.online) - Number(a.online) ||
      a.sobra - b.sobra ||
      a.ids.length - b.ids.length,
  )
}

/** La mesa que Citaly sugiere (la más justa y que mejor encaja). */
export function sugerirMesa(plano, personas, ocupadas, opciones = {}) {
  return opcionesParaDueno(plano, personas, ocupadas, opciones)[0] ?? null
}

/**
 * Cómo queda un turno: las mesas ya dadas, y las reservas que esperan mesa
 * sentadas "de mentira" en la mejor que les toca (sin pasar por las «solo
 * en el local»). Así se sabe si cabe un grupo más aunque aún no haya mesas
 * dadas.
 *   reservas: [{ mesaIds?, personas, estadoReserva }]  (solo las de ese turno)
 *   → { ocupadas: Set (dadas), apartadas: Set (dadas + de mentira), personas, sinSitio }
 */
export function simularTurno(plano, reservas) {
  const activas = reservas.filter((r) => r.estadoReserva !== 3)
  const ocupadas = new Set()
  let personas = 0
  for (const r of activas) {
    personas += Number(r.personas) || 0
    for (const id of mesasDeReserva(r)) ocupadas.add(id)
  }
  const apartadas = new Set(ocupadas)
  const sinSitio = []
  /* Los grupos grandes primero: son los que más cuesta sentar. */
  const esperando = activas.filter((r) => !mesasDeReserva(r).length && Number(r.personas) > 0).sort((a, b) => (b.personas ?? 0) - (a.personas ?? 0))
  for (const r of esperando) {
    const op = sugerirMesa(plano, r.personas, apartadas, { conLocal: false })
    if (op) op.ids.forEach((id) => apartadas.add(id))
    else sinSitio.push(r)
  }
  return { ocupadas, apartadas, personas, sinSitio }
}

/** Aforo del local: { max, seguro } (seguro = null si es un número fijo). */
export function aforoDe(reservaMesa) {
  const a = reservaMesa?.aforo
  const max = Number(a?.max)
  if (!Number.isFinite(max) || max <= 0) return null
  const seguro = Number(a?.seguro)
  return { max: Math.round(max), seguro: Number.isFinite(seguro) && seguro > 0 && seguro < max ? Math.round(seguro) : null }
}

/**
 * Cómo va el aforo con `personas` dentro:
 *   ok · cerca (pasó el número seguro) · lleno (justo el máximo) · pasado
 */
export function estadoAforo(aforo, personas) {
  if (!aforo) return { nivel: 'ok', max: null, seguro: null, quedan: null }
  const quedan = aforo.max - personas
  const nivel = personas > aforo.max ? 'pasado' : personas === aforo.max ? 'lleno' : aforo.seguro != null && personas > aforo.seguro ? 'cerca' : 'ok'
  return { nivel, max: aforo.max, seguro: aforo.seguro, quedan }
}

/**
 * ¿Puede un grupo reservar a esa hora? Hace falta las dos cosas:
 *   1. que no pase del aforo (si el dueño lo puso), y
 *   2. que quede alguna mesa o juntas para él, contando las reservas que
 *      aún esperan mesa (simularTurno).
 * motivo: null | 'aforo' | 'mesas'
 */
export function cabeGrupo(plano, reservasTurno, personas, aforo) {
  const turno = simularTurno(plano, reservasTurno)
  if (aforo && turno.personas + personas > aforo.max) return { cabe: false, motivo: 'aforo', turno }
  if (!sugerirMesa(plano, personas, turno.apartadas, { conLocal: false })) return { cabe: false, motivo: 'mesas', turno }
  return { cabe: true, motivo: null, turno }
}

/* ---------- asignar solo ---------- */

export const CASOS_POR_DEFECTO = { justa: 'auto', menos: 'dueno', mas: 'dueno', bajo: 'dueno' }

export function casosDe(reservaMesa) {
  const c = { ...CASOS_POR_DEFECTO, ...(reservaMesa?.casos ?? {}) }
  for (const k of Object.keys(CASOS_POR_DEFECTO)) if (c[k] !== 'auto') c[k] = 'dueno'
  return c
}

/**
 * Lo que hace Citaly cuando entra una reserva en un local que asigna solo:
 *   { mesaIds, caso } si la puede dar, o null si tiene que mirarla una persona.
 * Nunca asigna sola: unir mesas, pasar del número seguro del aforo, ni las
 * mesas «solo en el local».
 */
export function asignarSolo(plano, reservasTurno, personas, { reservaMesa, preferencias = [] } = {}) {
  const aforo = aforoDe(reservaMesa)
  const turno = simularTurno(plano, reservasTurno)
  const despues = estadoAforo(aforo, turno.personas + personas)
  if (despues.nivel === 'cerca' || despues.nivel === 'pasado') return null
  if (despues.nivel === 'lleno' && aforo?.seguro != null) return null
  const casos = casosDe(reservaMesa)
  /* La mejor mesa permitida que no deje sin sitio a nadie que ya espera. */
  const antes = turno.sinSitio.length
  const opciones = opcionesParaDueno(plano, personas, turno.ocupadas, { preferencias, conLocal: false })
  /* El caso lo marca la mejor opción que hay: si esa le toca al dueño, la mira él. */
  const caso = opciones[0]?.caso
  if (!caso || caso === 'juntas' || casos[caso] !== 'auto') return null
  for (const op of opciones) {
    if (op.caso !== caso) break
    const prueba = simularTurno(plano, [...reservasTurno, { mesaIds: op.ids, personas, estadoReserva: 1 }])
    if (prueba.sinSitio.length <= antes) return { mesaIds: op.ids, caso: op.caso }
  }
  return null
}
