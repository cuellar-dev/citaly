import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Share2 } from 'lucide-react'
import { useLocal } from '../hooks/useLocal.js'
import { useCatalogo } from '../services/catalogo.js'
import { hayApi } from '../services/api.js'
import { rutaQuieroAsi, trabajosDe, varsAmbiente } from '../utils/catalogo.js'
import { estadoApertura, notaLocal } from '../utils/descubre.js'
import { tipoDeLocal } from '../utils/fichaLocal.js'
import { urlPublica } from '../hooks/useMetaPagina.js'
import CatalogoVista from '../components/Catalogo/CatalogoVista.jsx'
import VisorTrabajo from '../components/Catalogo/VisorTrabajo.jsx'
import PanelPruebasCatalogo from '../components/Catalogo/PanelPruebasCatalogo.jsx'
import { PRUEBAS_VACIAS, aplicarPruebas } from '../components/Catalogo/pruebas.js'
import BarraReservaLocal from '../components/DetalleLocal/BarraReservaLocal.jsx'
import AvisoBreve from '../components/DetalleLocal/AvisoBreve.jsx'
import { PaginaEsqueleto } from '../components/Esqueletos/Esqueletos.jsx'
import TalyMomento from '../components/Taly/TalyMomento.jsx'

/* El catálogo de trabajos de un local: /local/:id/catalogo.
   ?foto=<id> abre esa foto en grande (así se puede compartir una foto).
   Se puede compartir entero: el dueño lo pone en su Instagram. */

/* El panel de pruebas de diseño solo existe en la demo y en desarrollo. */
const CON_PRUEBAS = import.meta.env.DEV || !hayApi

function CatalogoLocal() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { local, fresco } = useLocal(id)
  const { catalogo: original, estado } = useCatalogo(id)
  const [pruebas, setPruebas] = useState(PRUEBAS_VACIAS)
  const [aviso, setAviso] = useState(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const fotoAbierta = searchParams.get('foto')

  const catalogo = useMemo(() => aplicarPruebas(original, pruebas), [original, pruebas])
  /* El aviso de «Enlace copiado» se va solo. */
  useEffect(() => {
    if (!aviso) return undefined
    const t = setTimeout(() => setAviso(null), 2200)
    return () => clearTimeout(t)
  }, [aviso])
  const fotosVisor = useMemo(() => (catalogo?.fotos ?? []).filter((f) => f.rol !== 'antes'), [catalogo])

  if ((!local && !fresco) || estado === 'cargando') {
    return (
      <section aria-busy="true">
        <PaginaEsqueleto />
      </section>
    )
  }

  if (!local || !catalogo) {
    return (
      <section className="cat-vacio">
        <TalyMomento
          escena="loader"
          pose="busca"
          titulo="Aún no hay catálogo"
          texto={local ? `${local.localName} todavía no ha subido sus trabajos.` : 'No encontramos ese local.'}
          accion={local ? 'Volver a la ficha' : 'Volver a Descubre'}
          onAccion={() => navigate(local ? `/local/${id}` : '/')}
        />
      </section>
    )
  }

  const servicios = local.servicios ?? []
  const precios = servicios.map((s) => Number(s.precio) || 0).filter((p) => p > 0)
  const desde = precios.length ? `${Math.min(...precios)} CUP` : null
  const estadoLocal = estadoApertura(local)
  const { nota } = notaLocal(local)

  const abrir = (fotoId) => setSearchParams({ foto: fotoId }, { replace: Boolean(fotoAbierta) })
  const cerrar = () => setSearchParams({}, { replace: true })
  const quiero = (foto) => navigate(rutaQuieroAsi(id, foto))
  const reservarServicio = (servicioId) => navigate(`/local/${id}/reservar-cita?servicio=${encodeURIComponent(servicioId)}`)
  const reservar = () => navigate(local.lugar ? `/local/${id}/reservar` : `/local/${id}/reservar-cita`)

  async function compartir() {
    const url = urlPublica(`/local/${id}/catalogo`)
    const datos = { title: `Trabajos de ${local.localName}`, text: `Mira los trabajos de ${local.localName} en Citaly`, url }
    try {
      if (navigator.share) {
        await navigator.share(datos)
        return
      }
      await navigator.clipboard.writeText(url)
      setAviso('Enlace copiado')
    } catch {
      /* Cancelado por el usuario: nada que hacer. */
    }
  }

  return (
    /* Las variables del ambiente también aquí: la barra de reservar (fija,
       fuera del catálogo) se funde con el color del fondo del dueño. */
    <div className="cat-pagina" style={varsAmbiente(catalogo.ambiente)}>
      <CatalogoVista
        catalogo={catalogo}
        nombre={local.localName}
        servicios={servicios}
        onAbrir={abrir}
        onQuiero={local.lugar ? null : quiero}
        onReservarServicio={local.lugar ? null : reservarServicio}
      >
        <nav className="cat-barra" aria-label="Catálogo">
          <Link to={`/local/${id}`} className="cat-icono" aria-label={`Volver a ${local.localName}`}>
            <ArrowLeft size={21} />
          </Link>
          <div className="cat-barra-titulo">
            <strong>{local.localName}</strong>
            <small>
              {trabajosDe(catalogo).length} trabajos · {local.categoria}
            </small>
          </div>
          <button type="button" className="cat-icono" onClick={compartir} aria-label="Compartir el catálogo">
            <Share2 size={19} />
          </button>
        </nav>
      </CatalogoVista>

      <BarraReservaLocal
        precio={desde}
        nota={[nota ? `★ ${nota.toFixed(1)}` : null, estadoLocal.texto].filter(Boolean).join(' · ')}
        tipo={tipoDeLocal(local)}
        cerrado={!estadoLocal.abierto}
        onReservar={reservar}
      />

      {CON_PRUEBAS ? <PanelPruebasCatalogo catalogo={catalogo} pruebas={pruebas} onCambiar={setPruebas} /> : null}

      {fotoAbierta && fotosVisor.some((f) => f.id === fotoAbierta) ? (
        <VisorTrabajo
          fotos={fotosVisor}
          fotoId={fotoAbierta}
          servicios={servicios}
          estilo={varsAmbiente(catalogo.ambiente)}
          onCambiar={abrir}
          onCerrar={cerrar}
          onQuiero={local.lugar ? null : quiero}
        />
      ) : null}

      <AvisoBreve texto={aviso} />
    </div>
  )
}

export default CatalogoLocal
