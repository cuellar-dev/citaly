import { useEffect, useState } from 'react'
import { normalizarCatalogo } from '../utils/catalogo.js'

/* De dónde sale el catálogo de trabajos de un local (docs/catalogo.md).

   Hoy: los datos de prueba (data/trabajosDemo.js), en un trozo aparte que
   solo baja quien abre una ficha o un catálogo.
   🛠️ BACKEND (pendiente): GET /api/catalogo/local/:id. Cuando exista, aquí
   se pide al servidor y la demo queda solo para el modo sin backend.

   Siempre pasa por normalizarCatalogo(): lo que no esté en el esquema se
   descarta, venga de donde venga. */

const cache = new Map()
let modulo = null

async function crudoDe(localId) {
  modulo ??= await import('../data/trabajosDemo.js')
  return modulo.TRABAJOS_DEMO[localId] ?? null
}

/** El catálogo listo para pintar, o null si el local no tiene. */
export async function cargarCatalogo(localId) {
  if (!localId) return null
  if (cache.has(localId)) return cache.get(localId)
  const catalogo = normalizarCatalogo(await crudoDe(localId))
  cache.set(localId, catalogo)
  return catalogo
}

/** Lo que ya está en memoria, sin esperar (para pintar al momento). */
export const catalogoEnCache = (localId) => cache.get(localId)

/**
 * El catálogo de un local para una pantalla.
 * `estado`: 'cargando' | 'listo' (con catálogo) | 'vacio' (el local no tiene).
 */
export function useCatalogo(localId) {
  const [res, setRes] = useState(() => ({ id: localId, catalogo: catalogoEnCache(localId) }))

  let actual = res
  if (res.id !== localId) {
    actual = { id: localId, catalogo: catalogoEnCache(localId) }
    setRes(actual)
  }

  useEffect(() => {
    if (catalogoEnCache(localId) !== undefined) return undefined
    let vivo = true
    cargarCatalogo(localId)
      .then((catalogo) => {
        if (vivo) setRes({ id: localId, catalogo })
      })
      .catch(() => {
        if (vivo) setRes({ id: localId, catalogo: null })
      })
    return () => {
      vivo = false
    }
  }, [localId])

  const { catalogo } = actual
  const estado = catalogo === undefined ? 'cargando' : catalogo ? 'listo' : 'vacio'
  return { catalogo: catalogo ?? null, estado }
}
