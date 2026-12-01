import { Banknote, CalendarOff, CheckCheck, ChevronRight, Eye, Timer, UserPlus, Users, ZapOff } from 'lucide-react'
import './resumenNegocio.css'

/**
 * Panel rápido del día: siguiente cita, ocupación y estimado.
 * Solo presentación; MiNegocio (o un hook) arma los objetos y callbacks.
 * Cada pieza enseña una cifra y una línea; el desglose vive en su modal.
 */
function ResumenNegocio({
  siguiente,
  ocupacion,
  estimado,
  onSiguiente,
  onOcupacion,
  onEstimado,
  onPausarAgenda,
  onClienteExpress,
  pausa = null,
  onDiasLibres,
  aceptarSolo = false,
  onAceptarSolo,
  /* En locales de mesas el interruptor es «Dar mesas solo» y abre sus opciones. */
  etiquetaSolo = 'Aceptar solo',
  ayudaSolo = 'Las reservas entran ya aceptadas, sin que tengas que revisarlas',
  vistas = null,
}) {
  return (
    <section className="resumen-negocio" aria-label="Resumen del día">
      <TarjetaSiguiente datos={siguiente} onClick={onSiguiente} />

      <div className="resumen-negocio-metricas">
        <TarjetaOcupacion datos={ocupacion} onClick={onOcupacion} />
        <TarjetaEstimado datos={estimado} onClick={onEstimado} />
      </div>

      <div className="resumen-negocio-acciones">
        {/* En pausa el botón cambia de cara: lleno de mostaza y diciendo hasta
            cuándo. Tocarlo abre la misma hoja, pero para reanudar. */}
        <button
          type="button"
          className={`resumen-negocio-accion resumen-negocio-accion--pausa${pausa ? ' resumen-negocio-accion--pausada' : ''}`}
          onClick={onPausarAgenda}
          aria-label={pausa ? `Agenda en pausa hasta ${pausa.hasta}. Toca para reanudar` : 'Pausar la agenda'}
        >
          <ZapOff size={17} strokeWidth={2} aria-hidden="true" />
          {pausa ? (
            <span className="resumen-negocio-accion-pausa">
              En pausa
              <small>hasta {pausa.hasta}</small>
            </span>
          ) : (
            <span>Una pausa</span>
          )}
        </button>
        <button
          type="button"
          className="resumen-negocio-accion resumen-negocio-accion--express"
          onClick={onClienteExpress}
          title="Cliente sin reserva"
        >
          <UserPlus size={17} strokeWidth={2} aria-hidden="true" />
          <span>Abierto a la calle</span>
        </button>
        {onDiasLibres && (
          <button type="button" className="resumen-negocio-accion resumen-negocio-accion--libres" onClick={onDiasLibres}>
            <CalendarOff size={17} strokeWidth={2} aria-hidden="true" />
            <span>Días libres</span>
          </button>
        )}
        {onAceptarSolo && (
          <button
            type="button"
            role="switch"
            aria-checked={aceptarSolo}
            className={`resumen-negocio-accion resumen-negocio-accion--solo${aceptarSolo ? ' resumen-negocio-accion--solo-activo' : ''}`}
            onClick={() => onAceptarSolo(!aceptarSolo)}
            title={ayudaSolo}
          >
            <CheckCheck size={17} strokeWidth={2} aria-hidden="true" />
            <span className="resumen-negocio-solo-texto">
              {etiquetaSolo}
              <small>{aceptarSolo ? 'Encendido' : 'Apagado'}</small>
            </span>
            <span className="resumen-negocio-interruptor" aria-hidden="true" />
          </button>
        )}
      </div>

      {vistas && <LineaVistas vistas={vistas} />}
    </section>
  )
}

/* «Esta semana te vieron N personas»: lo que el local gana con estar en Citaly. */
function LineaVistas({ vistas }) {
  const { personas = 0, personasAntes = 0, reservas = 0 } = vistas
  const cambio = personasAntes > 0 ? Math.round(((personas - personasAntes) / personasAntes) * 100) : null
  return (
    <p className="resumen-negocio-vistas" aria-live="polite">
      <Eye size={15} strokeWidth={2.25} aria-hidden="true" />
      <span>
        Esta semana te vieron <b>{personas} {personas === 1 ? 'persona' : 'personas'}</b> en Descubre
        {reservas > 0 && (
          <>
            {' '}
            · <b>{reservas}</b> {reservas === 1 ? 'reserva' : 'reservas'}
          </>
        )}
        {cambio !== null && cambio !== 0 && (
          <span className={`resumen-negocio-vistas-cambio${cambio > 0 ? ' resumen-negocio-vistas-cambio--sube' : ''}`}>
            {cambio > 0 ? `+${cambio}` : cambio} % que la anterior
          </span>
        )}
      </span>
    </p>
  )
}

function TarjetaSiguiente({ datos, onClick }) {
  const vacia = !datos
  /* Cuánto falta dentro de una ventana de dos horas: lleno = ya está aquí. */
  const cercania = vacia ? 0 : Math.round((1 - Math.min(Math.max(datos.minutos, 0), 120) / 120) * 100)
  const enMinutos = !vacia && datos.minutos >= 0
  return (
    <button
      type="button"
      className={`resumen-negocio-siguiente${vacia ? ' resumen-negocio-siguiente--vacia' : ''}`}
      onClick={onClick}
      disabled={!onClick}
    >
      <span className="resumen-negocio-etiqueta">
        <Timer size={14} strokeWidth={2.25} aria-hidden="true" />
        Siguiente
      </span>

      <span className="resumen-negocio-siguiente-cuerpo">
        <span className="resumen-negocio-siguiente-valor">
          {vacia ? (
            'Libre'
          ) : (
            <>
              {enMinutos && <small>en</small>}
              {datos.valor}
            </>
          )}
        </span>
        <span className="resumen-negocio-siguiente-quien">
          {vacia ? (
            <span className="resumen-negocio-siguiente-hora resumen-negocio-siguiente-hora--suave">Nada más por hoy</span>
          ) : (
            <>
              <span className="resumen-negocio-siguiente-cliente">{datos.cliente}</span>
              <span className="resumen-negocio-siguiente-hora">{datos.hora}</span>
            </>
          )}
        </span>
        {!vacia && <ChevronRight className="resumen-negocio-siguiente-flecha" size={18} strokeWidth={2} aria-hidden="true" />}
      </span>

      {!vacia && (
        <span className="resumen-negocio-barra" role="presentation">
          <span className="resumen-negocio-barra-llenado" style={{ '--ancho': `${cercania}%` }} />
        </span>
      )}
    </button>
  )
}

function TarjetaOcupacion({ datos, onClick }) {
  const porcentaje = Math.min(Math.max(datos?.porcentaje ?? 0, 0), 100)
  const segmentos = (datos?.segmentos ?? []).filter((s) => s.cantidad > 0)
  return (
    <button type="button" className="resumen-negocio-tarjeta" onClick={onClick} disabled={!onClick}>
      <span className="resumen-negocio-etiqueta">
        <Users size={14} strokeWidth={2.25} aria-hidden="true" />
        Ocupación
      </span>
      <span className="resumen-negocio-valor">
        {porcentaje}
        <small>%</small>
      </span>
      <span className="resumen-negocio-pie">
        {datos?.ocupados ?? 0} de {datos?.capacidad ?? 0} {datos?.unidad ?? 'turnos'}
      </span>
      <span className="resumen-negocio-segmentos" role="presentation">
        {segmentos.map((s, i) => (
          <span
            key={s.id}
            className="resumen-negocio-segmento"
            style={{ flexGrow: s.cantidad, background: s.color, '--i': i }}
          />
        ))}
      </span>
    </button>
  )
}

function TarjetaEstimado({ datos, onClick }) {
  const total = datos?.total ?? 0
  const cobradoPct = total ? Math.round(((datos?.cobrado ?? 0) / total) * 100) : 0
  return (
    <button type="button" className="resumen-negocio-tarjeta" onClick={onClick} disabled={!onClick}>
      <span className="resumen-negocio-etiqueta">
        <Banknote size={14} strokeWidth={2.25} aria-hidden="true" />
        Estimado
      </span>
      <span className="resumen-negocio-valor">
        {total}
        <small>CUP</small>
      </span>
      <span className="resumen-negocio-pie">
        <b>{datos?.cobrado ?? 0}</b> ya cobrados
      </span>
      <span className="resumen-negocio-barra" role="presentation">
        <span className="resumen-negocio-barra-llenado" style={{ '--ancho': `${cobradoPct}%` }} />
      </span>
    </button>
  )
}

export default ResumenNegocio
