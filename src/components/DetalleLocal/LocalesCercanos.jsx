import { useEffect, useMemo, useState } from 'react'
import { hayApi } from '../../services/api.js'
import { buscarLocalesApi } from '../../services/descubreApi.js'
import { getAllLocales, recordarResumenes } from '../../services/locales.js'
import { cercanosA, textoDistancia } from '../../utils/distancia.js'
import RailDescubre from '../Descubre/RailDescubre.jsx'
import TarjetaLocalCompacta from '../Descubre/TarjetaLocalCompacta.jsx'
import './localesCercanos.css'

/* Final de la ficha: los locales que quedan cerca de este, del más cercano al
   más lejos, con la distancia en línea recta (haversine) sobre cada tarjeta.
   Es la misma fila deslizable de Descubre. Si el local no tiene coordenadas o
   no hay nada a menos de 30 km, la sección no sale.

   Con backend (02-12-2026, docs/web-al-100.md) los candidatos los da el
   servidor, ya ordenados por cercanía (GET /api/descubre/buscar?lat&lng).
   Antes salían de la demo y de las fichas ya abiertas: un local real solo
   tenía «cerca» lo que alguien hubiera visitado antes. */

const tienePunto = (l) => Number.isFinite(Number(l?.lat)) && Number.isFinite(Number(l?.lng)) && l?.lat !== null && l?.lng !== null

function LocalesCercanos({ local, id = 'local-cercanos', style }) {
  const [remotos, setRemotos] = useState({ id: null, lista: [] })
  const conPunto = hayApi && tienePunto(local)

  useEffect(() => {
    if (!conPunto) return undefined
    let vivo = true
    buscarLocalesApi({ lat: Number(local.lat), lng: Number(local.lng), excluir: local.id, limite: 20 })
      .then((lista) => {
        recordarResumenes(lista)
        if (vivo) setRemotos({ id: local.id, lista })
      })
      .catch(() => {
        /* Sin conexión la sección no sale; no es algo que haya que avisar. */
      })
    return () => {
      vivo = false
    }
  }, [conPunto, local?.id, local?.lat, local?.lng])

  const cercanos = useMemo(() => {
    if (!hayApi) return cercanosA(local, getAllLocales())
    return remotos.id === local?.id ? cercanosA(local, remotos.lista) : []
  }, [local, remotos])
  if (!cercanos.length) return null

  return (
    <section id={id} className="detalle-local-cercanos detalle-local-entra" style={style}>
      <RailDescubre
        titulo="Cerca de aquí"
        nota={cercanos.length === 1 ? '1 sitio' : `${cercanos.length} sitios`}
      >
        {cercanos.map(({ local: otro, metros }) => (
          <TarjetaLocalCompacta key={otro.id} local={otro} distancia={textoDistancia(metros)} />
        ))}
      </RailDescubre>
    </section>
  )
}

export default LocalesCercanos
