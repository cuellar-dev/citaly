import { caja, dimensiones, mesasDe, zonaDe } from './modelo.js'

/* «Cómo llegar a tu mesa»: una frase y un camino dibujado desde la entrada.
   Es una ayuda, no un GPS: dice el lado (mirando desde la puerta hacia
   dentro) y si está cerca de la entrada o al fondo. */

const centro = (p) => {
  const c = caja(p)
  return { x: c.x + c.w / 2, y: c.y + c.h / 2 }
}

/** La entrada del mismo piso o parte que la mesa (o null). */
export function entradaDe(plano, mesa) {
  return plano.piezas.find((p) => p.tipo === 'entrada' && p.piso === mesa.piso) ?? null
}

/**
 * Camino de la entrada a la mesa: dos tramos rectos, como se anda por una
 * sala (primero hacia dentro, luego de lado). [{x,y}, {x,y}, {x,y}] o null.
 */
export function caminoA(plano, mesa) {
  const entrada = mesa && entradaDe(plano, mesa)
  if (!entrada) return null
  const a = centro(entrada)
  const b = centro(mesa)
  const { ancho, alto } = dimensiones(plano, mesa.piso)
  const vertical = Math.min(a.y, alto - a.y) <= Math.min(a.x, ancho - a.x)
  return vertical ? [a, { x: a.x, y: b.y }, b] : [a, { x: b.x, y: a.y }, b]
}

/** «Entrando, a la derecha, al fondo · junto a la ventana». */
export function comoLlegar(plano, mesaIds) {
  const porId = new Map(mesasDe(plano).map((m) => [m.id, m]))
  const mesa = porId.get(mesaIds?.[0])
  if (!mesa) return null
  const espacio = plano.pisos.find((p) => p.id === mesa.piso)
  const partes = []
  if (espacio?.parte) partes.push(`Está en «${espacio.nombre}»`)
  else if (plano.pisos.filter((p) => !p.parte).length > 1) partes.push(`En ${espacio?.nombre?.toLowerCase() ?? 'otro piso'}`)

  const entrada = entradaDe(plano, mesa)
  if (entrada) {
    const { ancho, alto } = dimensiones(plano, mesa.piso)
    const a = centro(entrada)
    const b = centro(mesa)
    /* Pared de la puerta → hacia dónde se mira al entrar. */
    const lados = [
      { d: a.y, f: { x: 0, y: 1 }, fondo: alto },
      { d: alto - a.y, f: { x: 0, y: -1 }, fondo: alto },
      { d: a.x, f: { x: 1, y: 0 }, fondo: ancho },
      { d: ancho - a.x, f: { x: -1, y: 0 }, fondo: ancho },
    ].sort((p, q) => p.d - q.d)
    const { f, fondo } = lados[0]
    const derecha = { x: -f.y, y: f.x }
    const v = { x: b.x - a.x, y: b.y - a.y }
    const adelante = v.x * f.x + v.y * f.y
    const lado = v.x * derecha.x + v.y * derecha.y
    const ancho2 = fondo === alto ? ancho : alto
    const textoLado = Math.abs(lado) < ancho2 * 0.15 ? 'de frente' : lado > 0 ? 'a la derecha' : 'a la izquierda'
    const textoFondo = adelante < fondo * 0.33 ? 'cerca de la entrada' : adelante > fondo * 0.66 ? 'al fondo' : 'a media sala'
    partes.push(`${partes.length ? 'entrando' : 'Entrando'}, ${textoLado}, ${textoFondo}`)
  }
  const zona = zonaDe(plano, mesa)
  if (zona && !espacio?.parte) partes.push(`en ${zona.toLowerCase().startsWith('la ') || zona.toLowerCase().startsWith('el ') ? zona : `«${zona}»`}`)
  if (mesa.rasgos?.includes('ventana')) partes.push('junto a la ventana')
  if (!partes.length) return null
  const frase = partes.join(', ')
  return `${frase.charAt(0).toUpperCase()}${frase.slice(1)}.`
}
