import { Armchair, CircleCheck, Clock, Footprints, Hourglass, Link2, MapPin, MessageSquareText, UsersRound } from 'lucide-react'
import TarjetaCita, { DatoCita } from '../CitaCard/TarjetaCita.jsx'
import MapaMesas from '../MapaMesas/MapaMesas.jsx'
import Plano from '../../plano/Plano.jsx'
import { RASGOS } from '../../plano/modelo.js'
import { caminoA } from '../../plano/llegar.js'
import './citaLugar.css'

/* Tarjeta de una reserva de mesa (desde el 01-12-2026).

   - Esperando mesa: el local la está eligiendo. Se dice hasta cuándo como
     muy tarde y lo que pidió el cliente.
   - Con mesa: «Tu mesa». Es el momento bonito: la mesa con su nombre en
     grande, cómo es, fotos de su zona (si el dueño las subió), el plano con
     el camino desde la entrada y lo práctico para llegar sin preguntar.
   - Las reservas de grupo antiguas, sin mesa, enseñan su aviso de siempre. */

const NOMBRE_RASGO = new Map(RASGOS.map((r) => [r.id, r.nombre]))

function TuMesa({ plano, mesaIds, mesaCodigo, mesaUbicacion, capacidad, personas, rasgos, fotos, comoLlegar, tolerancia, consumoTexto, zonaNombre }) {
  const ids = mesaIds?.length ? mesaIds : []
  const juntas = ids.length > 1
  const mesa = plano?.piezas.find((p) => p.id === ids[0])
  const camino = mesa ? caminoA(plano, mesa) : null
  const Icono = juntas ? Link2 : Armchair

  return (
    <div className="tu-mesa">
      <div className="tu-mesa-cabeza">
        <span className="tu-mesa-icono" aria-hidden="true">
          <Icono size={20} strokeWidth={2.2} />
        </span>
        <div>
          <p className="tu-mesa-eyebrow">
            <CircleCheck size={13} strokeWidth={2.6} aria-hidden="true" />
            {juntas ? 'El local te dio mesas' : 'El local te dio mesa'}
          </p>
          <p className="tu-mesa-nombre">{mesaCodigo ?? 'Tu mesa'}</p>
          <p className="tu-mesa-zona">
            {[mesaUbicacion, capacidad ? `para ${capacidad}` : null].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      {rasgos?.length > 0 && (
        <ul className="tu-mesa-rasgos" aria-label="Cómo es tu mesa">
          {rasgos.map((r) => (
            <li key={r}>{NOMBRE_RASGO.get(r) ?? r}</li>
          ))}
        </ul>
      )}

      {fotos?.length > 0 && (
        <div className="tu-mesa-fotos" role="group" aria-label={`Fotos de ${zonaNombre ?? 'tu zona'}`}>
          {fotos.map((url, i) => (
            <img key={`${i}-${url.slice(-40)}`} src={url} alt={`${zonaNombre ?? 'Tu zona'}, foto ${i + 1}`} loading="lazy" />
          ))}
        </div>
      )}

      {plano && mesa && (
        <div className="tu-mesa-plano" role="img" aria-label={`Plano del local, ${mesaCodigo ?? 'tu mesa'} marcada`}>
          <Plano plano={plano} piso={mesa.piso} elegidas={ids} unir={juntas} camino={camino} />
        </div>
      )}

      <ul className="tu-mesa-practico">
        {comoLlegar && (
          <li>
            <Footprints size={15} strokeWidth={2.2} aria-hidden="true" />
            {comoLlegar}
          </li>
        )}
        <li>
          <MessageSquareText size={15} strokeWidth={2.2} aria-hidden="true" />
          En la puerta di que vienes a {juntas ? 'las mesas' : 'la'} {mesaCodigo}.
        </li>
        {tolerancia ? (
          <li>
            <Clock size={15} strokeWidth={2.2} aria-hidden="true" />
            Si llegas tarde, te la guardan {tolerancia} minutos.
          </li>
        ) : null}
        {personas ? (
          <li>
            <UsersRound size={15} strokeWidth={2.2} aria-hidden="true" />
            Preparada para {personas} {personas === 1 ? 'persona' : 'personas'}
            {consumoTexto ? ` · ${consumoTexto}` : ''}.
          </li>
        ) : null}
      </ul>
    </div>
  )
}

function PreparandoMesa({ personas, preferencias, plazoTexto, notas }) {
  return (
    <div className="mesa-preparando" role="status">
      <span className="mesa-preparando-icono" aria-hidden="true">
        <Hourglass size={18} strokeWidth={2.3} />
      </span>
      <div>
        <p className="mesa-preparando-titulo">El local te está preparando la mesa</p>
        <p className="mesa-preparando-texto">
          Para {personas} {personas === 1 ? 'persona' : 'personas'}. Te avisamos en cuanto la tengas
          {plazoTexto ? `, como muy tarde a las ${plazoTexto}` : ''}.
        </p>
        {(preferencias?.length > 0 || notas) && (
          <ul className="tu-mesa-rasgos" aria-label="Lo que pediste">
            {(preferencias ?? []).map((p) => (
              <li key={p}>{NOMBRE_RASGO.get(p) ?? p}</li>
            ))}
            {notas && <li className="tu-mesa-rasgos-nota">«{notas}»</li>}
          </ul>
        )}
      </div>
    </div>
  )
}

function CitaLugar({
  lugar,
  wasa,
  telefono,
  coste,
  estadoReserva = 0,
  mesaId,
  mesaIds,
  plano,
  mesaCodigo,
  mesaUbicacion,
  capacidad,
  diaTexto,
  horaTexto,
  estadoTexto,
  consumoTexto,
  mapsHref,
  grupoGrande = false,
  minimoPersonas,
  personas,
  preferencias,
  notas,
  plazoTexto,
  rasgos,
  fotos,
  zonaNombre,
  comoLlegar,
  tolerancia,
  onVoyPaAlla,
  onCancelar,
  propuesta,
  horaAnteriorTexto,
  onAceptarHora,
  onOtraHora,
  pasada = false,
  proxima = false,
}) {
  const ids = mesaIds?.length ? mesaIds : mesaId != null ? [mesaId] : []
  const conMesa = ids.length > 0
  const esperando = !conMesa && !grupoGrande && estadoReserva === 0

  return (
    <TarjetaCita
      lugar={lugar}
      tipo={grupoGrande ? 'Grupo' : 'Mesa'}
      diaTexto={diaTexto}
      horaTexto={horaTexto}
      estadoReserva={estadoReserva}
      estadoTexto={estadoTexto}
      coste={coste}
      costeEtiqueta="Reserva"
      wasa={wasa}
      telefono={telefono}
      mapsHref={mapsHref}
      textoCancelar="Cancelar mesa"
      notaPendiente="Cuando el local te dé mesa, podrás confirmar que vas."
      onVoyPaAlla={onVoyPaAlla}
      onCancelar={onCancelar}
      propuesta={propuesta}
      horaAnteriorTexto={horaAnteriorTexto}
      onAceptarHora={onAceptarHora}
      onOtraHora={onOtraHora}
      pasada={pasada}
      proxima={proxima}
      etiquetaAria={grupoGrande ? `Reserva de grupo en ${lugar}` : `Reserva en ${lugar}`}
    >
      {grupoGrande ? (
        <>
          <dl className="tarjeta-cita-datos">
            <DatoCita etiqueta="Grupo" ancho>
              {minimoPersonas ? `Más de ${minimoPersonas} personas` : 'Grupo grande'}
            </DatoCita>
          </dl>
          <p className="tarjeta-cita-grupo">
            <UsersRound size={16} strokeWidth={2} aria-hidden="true" />
            Juntan las mesas al llegar. Si quieres adelantarlo, escríbeles.
          </p>
        </>
      ) : conMesa && !pasada && estadoReserva !== 3 ? (
        <TuMesa
          plano={plano}
          mesaIds={ids}
          mesaCodigo={mesaCodigo}
          mesaUbicacion={mesaUbicacion}
          capacidad={capacidad}
          personas={personas}
          rasgos={rasgos}
          fotos={fotos}
          zonaNombre={zonaNombre}
          comoLlegar={comoLlegar}
          tolerancia={tolerancia}
          consumoTexto={consumoTexto}
        />
      ) : esperando && !pasada ? (
        <PreparandoMesa personas={personas} preferencias={preferencias} plazoTexto={plazoTexto} notas={notas} />
      ) : (
        <>
          <dl className="tarjeta-cita-datos">
            <DatoCita etiqueta="Mesa">
              {conMesa ? `${mesaCodigo ?? '—'}${capacidad != null ? ` (${capacidad} pers.)` : ''}` : 'Sin mesa'}
            </DatoCita>
            <DatoCita etiqueta="Zona">{mesaUbicacion ?? '—'}</DatoCita>
            <DatoCita etiqueta="Consumo" ancho>
              {consumoTexto ?? '—'}
            </DatoCita>
          </dl>
          {conMesa && (
            <div className="tarjeta-cita-mapa" role="img" aria-label={`Plano del local, mesa ${mesaCodigo ?? ''} marcada`}>
              <MapaMesas plano={plano} mesaSeleccionada={{ id: ids[0], ids, junta: ids.length > 1 }} soloLectura />
            </div>
          )}
          {!conMesa && mesaUbicacion == null && (
            <p className="tarjeta-cita-grupo">
              <MapPin size={16} strokeWidth={2} aria-hidden="true" />
              Esta reserva no llegó a tener mesa.
            </p>
          )}
        </>
      )}
    </TarjetaCita>
  )
}

export default CitaLugar
