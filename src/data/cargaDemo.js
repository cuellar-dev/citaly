/* Carga diferida del catálogo de la demo (data/catalogoDemo.js).

   Antes locales.json iba dentro del JS de entrada: todo el que abría Citaly
   se bajaba los datos de demo, aunque hubiera backend. Ahora es un trozo
   aparte que se pide con cargarDemo():
     · sin backend (VITE_API_URL vacío), main.jsx lo espera antes de pintar;
     · con backend, se pide cuando el navegador está libre, solo para
       rellenar huecos de los locales sembrados (fotos, opiniones de ejemplo).
   Mientras no ha llegado, catalogo() devuelve []. */

let modulo = null
let promesa = null

export const DEMO_LISTA_EVENTO = 'citaly:demo-lista'

export function cargarDemo() {
  promesa ??= import('./catalogoDemo.js').then((m) => {
    modulo = m
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(DEMO_LISTA_EVENTO))
    return m
  })
  return promesa
}

export const demoLista = () => modulo !== null
export const catalogo = () => modulo?.catalogoDemo() ?? []
export const localesJsonDemo = () => modulo?.localesJson ?? []
