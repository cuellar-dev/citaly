import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { sembrarDemoExtra, seedCitasIfEmpty } from './services/storage.js'
import { citasDemo } from './data/citasDemo.js'
import { suscripcionesDemo } from './data/suscripcionesDemo.js'
import { recargarUnaVez } from './utils/recarga.js'
import { hayApi } from './services/api.js'
import { cargarDemo } from './data/cargaDemo.js'

/* DEMO: siembra citas de ejemplo en localStorage. Con backend no: las citas
   de mentira se mezclarían con las de una cuenta de verdad. */
if (!hayApi) {
  seedCitasIfEmpty(citasDemo())
  sembrarDemoExtra(citasDemo(), suscripcionesDemo())
}

/* Vite avisa con este evento cuando no puede bajar el trozo de una página
   (típico tras un deploy: la pestaña abierta busca un archivo que ya no
   existe). Una recarga trae la versión nueva. Si ya se recargó una vez en
   esta sesión, se deja seguir y lo recoge ErrorPagina con un aviso. */
window.addEventListener('vite:preloadError', (event) => {
  if (navigator.onLine === false) return
  if (recargarUnaVez()) event.preventDefault()
})

const pintar = () =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )

/* El catálogo de la demo va en un trozo aparte (data/cargaDemo.js). Sin
   backend es la app entera: se espera a tenerlo. Con backend no hace falta
   para pintar: se pide cuando el navegador queda libre. */
if (hayApi) {
  pintar()
  const cuandoLibre = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500))
  cuandoLibre(() => cargarDemo().catch(() => {}))
} else {
  cargarDemo()
    .catch(() => {})
    .finally(pintar)
}
