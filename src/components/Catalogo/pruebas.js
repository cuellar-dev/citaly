/* Las pruebas de diseño del panel (solo demo y desarrollo): cambios "encima"
   del catálogo normalizado, que no se guardan. */

/** Mezcla las pruebas sobre el catálogo normalizado. */
export function aplicarPruebas(catalogo, pruebas) {
  if (!catalogo) return catalogo
  return {
    ...catalogo,
    ambiente: { ...catalogo.ambiente, ...pruebas.ambiente },
    portada: catalogo.portada ? { ...catalogo.portada, ...pruebas.portada } : null,
    bloques: catalogo.bloques.map((b) => ({ ...b, ...pruebas.bloques[b.id] })),
  }
}

export const PRUEBAS_VACIAS = { ambiente: {}, portada: {}, bloques: {} }
