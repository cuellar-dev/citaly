import locales from './locales.json'
import { localesDemo } from './localesDemo.js'
import { conOpinionesVariadas } from './opinionesDemo.js'
import { CUENTA_TRABAJOS_DEMO } from './trabajosDemo.js'

/* El catálogo de la demo (≈ 90 KB de datos). Ya no va en el JS inicial: lo
   trae data/cargaDemo.js en un trozo aparte. Sin backend se espera a tenerlo
   antes de pintar; con backend se baja después, sin bloquear, solo para
   rellenar lo que el servidor aún no guarda (ver services/locales.js). */

let cache = null

/** Los locales de demo, con opiniones y estrellas variadas (data/opinionesDemo.js). */
export function catalogoDemo() {
  /* `trabajos`: cuántas fotos tiene su catálogo (insignia de Descubre).
     🛠️ Con backend lo dará el servidor en el listado de locales. */
  cache ??= [...locales, ...localesDemo]
    .map(conOpinionesVariadas)
    .map((l) => (CUENTA_TRABAJOS_DEMO[l.id] ? { ...l, trabajos: CUENTA_TRABAJOS_DEMO[l.id] } : l))
  return cache
}

export { locales as localesJson }
