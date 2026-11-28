import locales from './locales.json'
import { localesDemo } from './localesDemo.js'
import { conOpinionesVariadas } from './opinionesDemo.js'

/* El catálogo de la demo (≈ 90 KB de datos). Ya no va en el JS inicial: lo
   trae data/cargaDemo.js en un trozo aparte. Sin backend se espera a tenerlo
   antes de pintar; con backend se baja después, sin bloquear, solo para
   rellenar lo que el servidor aún no guarda (ver services/locales.js). */

let cache = null

/** Los locales de demo, con opiniones y estrellas variadas (data/opinionesDemo.js). */
export function catalogoDemo() {
  cache ??= [...locales, ...localesDemo].map(conOpinionesVariadas)
  return cache
}

export { locales as localesJson }
