import TarjetaCita from '../CitaCard/TarjetaCita.jsx'
import { CitaReferencia } from '../Catalogo/CitaReferencia.jsx'
import { duracionAMinutos, duracionTexto } from '../../utils/fichaLocal.js'

/* Tarjeta de una cita de servicio (peluquería, barbería, etc.). */
function CitaServicio({
  lugar,
  wasa,
  telefono,
  coste,
  servicios,
  lineas = [],
  estadoReserva = 0,
  diaTexto,
  horaTexto,
  estadoTexto,
  mapsHref,
  onVoyPaAlla,
  onCancelar,
  propuesta,
  horaAnteriorTexto,
  onAceptarHora,
  onOtraHora,
  pasada = false,
  proxima = false,
  /* «Lo quiero así»: la foto del catálogo que marcó al reservar. */
  referencia = null,
}) {
  return (
    <TarjetaCita
      lugar={lugar}
      tipo="Servicio"
      diaTexto={diaTexto}
      horaTexto={horaTexto}
      estadoReserva={estadoReserva}
      estadoTexto={estadoTexto}
      coste={coste}
      costeEtiqueta="Total"
      wasa={wasa}
      telefono={telefono}
      mapsHref={mapsHref}
      textoCancelar="Cancelar cita"
      onVoyPaAlla={onVoyPaAlla}
      onCancelar={onCancelar}
      propuesta={propuesta}
      horaAnteriorTexto={horaAnteriorTexto}
      onAceptarHora={onAceptarHora}
      onOtraHora={onOtraHora}
      pasada={pasada}
      proxima={proxima}
      etiquetaAria={`Cita en ${lugar}`}
    >
      {lineas.length > 0 ? (
        <ul className="tarjeta-cita-lista" aria-label="Servicios">
          {lineas.map((linea) => (
            <li key={linea.id ?? linea.nombre}>
              <span className="tarjeta-cita-lista-nombre">
                {linea.nombre}
                {linea.duracion ? ` (${duracionTexto(duracionAMinutos(linea.duracion))})` : ''}
              </span>
              <span className="tarjeta-cita-lista-precio">
                {linea.precio === 0 ? 'GRATIS' : `${linea.precio} CUP`}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="tarjeta-cita-nota">{servicios}</p>
      )}
      {referencia?.url ? <CitaReferencia foto={referencia} compacta /> : null}
    </TarjetaCita>
  )
}

export default CitaServicio
