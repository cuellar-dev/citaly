import { useEffect, useMemo, useRef, useState } from 'react'
import { metrosATi } from '../utils/distancia.js'
import { getUbicacion } from '../services/ubicacion.js'
import { ArrowLeft, Clock, Footprints, Search, SlidersHorizontal, Trophy, X } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import TarjetaLocal from '../components/TarjetaLocal/TarjetaLocal.jsx'
import CarruselLocales from '../components/Busqueda/CarruselLocales.jsx'
import PanelFiltros from '../components/Filtros/PanelFiltros.jsx'
import TalyMomento from '../components/Taly/TalyMomento.jsx'
import talyBuscando from '../components/Taly/taly-buscando-animado.svg'
import talySinResultados from '../components/Taly/taly-sin-resultados-animado.svg'
import { getAllLocales, recordarResumenes } from '../services/locales.js'
import { hayApi } from '../services/api.js'
import { buscarLocalesApi, cargarResumen } from '../services/descubreApi.js'
import { contarFiltro } from '../services/usoFiltros.js'
import { estaAbierto } from '../utils/fichaLocal.js'
import { notaLocal } from '../utils/descubre.js'
import {
  buscarLocales,
  coincideFiltros,
  filtrosIniciales,
  hayFiltrosActivos,
  resumenFiltros,
} from '../utils/busqueda.js'
import './Busqueda.css'

const ESPERA_TECLEO = 400

function Busqueda() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  /* De dónde salen las filas de abajo, las categorías y las opciones de los
     filtros: sin backend, la demo; con backend, el feed de Descubre (los
     mejores locales, no el catálogo entero). Los RESULTADOS, con backend, los
     busca el servidor (más abajo): antes se buscaba solo entre la demo y las
     fichas ya abiertas, y un local nuevo no salía hasta que alguien lo abría. */
  const [locales, setLocales] = useState(() => (hayApi ? [] : getAllLocales()))
  useEffect(() => {
    if (!hayApi) return undefined
    let vivo = true
    cargarResumen()
      .then((lista) => {
        recordarResumenes(lista)
        if (vivo) setLocales(lista)
      })
      .catch(() => {
        /* Sin feed no hay filas ni categorías; la búsqueda sigue funcionando. */
      })
    return () => {
      vivo = false
    }
  }, [])

  const [query, setQuery] = useState(() => params.get('q') || '')
  const [busqueda, setBusqueda] = useState(() => params.get('q') || '')
  const filtrosDeRuta = location.state?.filtros || filtrosIniciales
  const [filtros, setFiltros] = useState(filtrosDeRuta)
  const [filtrosAplicados, setFiltrosAplicados] = useState(filtrosDeRuta)
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false)
  const temporizadorRef = useRef(null)

  /* El tecleo espera; la lupa y el Enter no. Antes el botón de buscar hacía lo
     mismo que el debounce y además no lo cancelaba, así que medio segundo
     después el efecto volvía a dispararse encima. */
  useEffect(() => {
    temporizadorRef.current = window.setTimeout(() => {
      setBusqueda(query.trim())
    }, ESPERA_TECLEO)
    return () => window.clearTimeout(temporizadorRef.current)
  }, [query])

  /* La URL sigue a la búsqueda ya confirmada, no a cada tecla. */
  useEffect(() => {
    setParams(busqueda ? { q: busqueda } : {}, { replace: true })
  }, [busqueda, setParams])

  const tecleando = query.trim() !== busqueda

  function buscarYa() {
    window.clearTimeout(temporizadorRef.current)
    setBusqueda(query.trim())
  }

  const conFiltros = hayFiltrosActivos(filtrosAplicados)
  /* Sin texto ni filtros no hay nada que listar: enseñar el catálogo entero
     no es una búsqueda. Sale un arranque con categorías y las filas curadas. */
  const hayAlgo = Boolean(busqueda) || conFiltros

  /* Con backend: el servidor busca por nombre, categoría y zona
     (GET /api/descubre/buscar) y aquí se ordena por lo bien que encaja el
     nombre y se aplican «abiertos ahora» y la nota, que dependen del reloj y
     de cómo pinta la nota la tarjeta. `clave` dice a qué búsqueda pertenece
     la respuesta: mientras no coincide con la actual, se está buscando. */
  const [intento, setIntento] = useState(0)
  const [remoto, setRemoto] = useState({ clave: '', error: false, locales: [] })
  const claveRemota =
    hayApi && hayAlgo
      ? JSON.stringify([busqueda, filtrosAplicados.categoria, filtrosAplicados.zona, intento])
      : ''
  useEffect(() => {
    if (!claveRemota) return undefined
    let vivo = true
    buscarLocalesApi({
      q: busqueda,
      categoria: filtrosAplicados.categoria !== 'Todas' ? filtrosAplicados.categoria : null,
      zona: filtrosAplicados.zona !== 'Todas' ? filtrosAplicados.zona : null,
      limite: 50,
    })
      .then((lista) => {
        recordarResumenes(lista)
        if (vivo) setRemoto({ clave: claveRemota, error: false, locales: lista })
      })
      .catch(() => {
        if (vivo) setRemoto({ clave: claveRemota, error: true, locales: [] })
      })
    return () => {
      vivo = false
    }
    // La clave ya resume busqueda, categoría, zona e intento.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveRemota])
  const respuestaAlDia = remoto.clave === claveRemota
  const buscandoServidor = Boolean(claveRemota) && !respuestaAlDia
  const fallo = Boolean(claveRemota) && respuestaAlDia && remoto.error

  const resultados = useMemo(() => {
    if (!hayAlgo) return []
    const candidatos = hayApi ? (respuestaAlDia ? remoto.locales : []) : locales
    const porTexto = buscarLocales(candidatos, busqueda)
    return porTexto.filter((local) => coincideFiltros(local, filtrosAplicados))
  }, [locales, busqueda, filtrosAplicados, hayAlgo, respuestaAlDia, remoto.locales])

  /* Las categorías con más locales, para empezar a buscar con un toque. */
  const categorias = useMemo(() => {
    const cuenta = new Map()
    locales.forEach((l) => l.categoria && cuenta.set(l.categoria, (cuenta.get(l.categoria) ?? 0) + 1))
    return [...cuenta.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)
  }, [locales])

  /* Varias filas con criterios distintos, para que debajo de los resultados
     siga habiendo algo que mirar. Cada local aparece UNA sola vez en toda la
     pantalla: lo que ya salió arriba no se repite abajo, y lo que entra en una
     fila no entra en la siguiente. Antes había dos carruseles que mostraban
     los mismos locales que ya estaban listados. */
  const filas = useMemo(() => {
    const usados = new Set(resultados.map((l) => l.id))
    const libres = () => locales.filter((local) => !usados.has(local.id))

    const tomar = (lista, cuantos = 8) => {
      const elegidos = lista.slice(0, cuantos)
      elegidos.forEach((local) => usados.add(local.id))
      return elegidos
    }

    const mejores = tomar(
      libres()
        .map((local) => ({ local, nota: notaLocal(local).nota }))
        .sort((a, b) => b.nota - a.nota)
        .filter((x) => x.nota > 0)
        .map((x) => x.local),
      6,
    )

    const abiertos = tomar(libres().filter((local) => estaAbierto(local)), 6)

    /* "Te pudieran gustar": del mismo tipo que lo que estás mirando. Si no hay
       búsqueda, los más cercanos, que es la otra razón natural para ir. */
    /* Cerca de verdad solo si compartiste tu ubicación (services/ubicacion.js);
       antes ordenaba por un campo `metros` fijo que no sabía dónde estás. */
    const ubicacion = getUbicacion()
    const categoriasVistas = new Set(resultados.map((l) => l.categoria))
    const afines = categoriasVistas.size
      ? libres().filter((local) => categoriasVistas.has(local.categoria))
      : ubicacion
        ? [...libres()].sort((a, b) => (metrosATi(a, ubicacion) ?? Infinity) - (metrosATi(b, ubicacion) ?? Infinity))
        : libres()

    const parecidos = tomar(afines, 6)

    return [
      {
        id: 'mejores',
        icono: Trophy,
        eyebrow: 'Los mejores puntuados',
        titulo: 'Los que más gustan',
        locales: mejores,
      },
      {
        id: 'abiertos',
        icono: Clock,
        eyebrow: 'Con las puertas abiertas',
        titulo: 'Puedes ir ahora mismo',
        locales: abiertos,
      },
      {
        id: 'parecidos',
        icono: Footprints,
        eyebrow: categoriasVistas.size ? 'Del mismo estilo' : ubicacion ? 'A un paso' : 'Para seguir mirando',
        titulo: 'Te pudieran gustar',
        locales: parecidos,
      },
    ].filter((fila) => fila.locales.length > 0)
  }, [locales, resultados])

  const chips = resumenFiltros(filtrosAplicados)

  /* Tocar una categoría la pone como FILTRO (se ve como chip y se quita).
     Antes escribía su nombre en la caja, que solo busca en el nombre del
     local: «Barbería» no encontraba una barbería llamada «Los Hermanos». */
  function buscarCategoria(categoria) {
    window.clearTimeout(temporizadorRef.current)
    setQuery('')
    setBusqueda('')
    const siguiente = { ...filtrosAplicados, categoria }
    setFiltros(siguiente)
    setFiltrosAplicados(siguiente)
    /* Señal de afinidad para Descubre (utils/ranking/perfil.js). */
    contarFiltro(categoria)
  }

  function quitarChip(chip) {
    const siguiente = { ...filtrosAplicados, [chip.campo]: chip.valor }
    setFiltros(siguiente)
    setFiltrosAplicados(siguiente)
  }

  function limpiarTodo() {
    window.clearTimeout(temporizadorRef.current)
    setFiltros(filtrosIniciales)
    setFiltrosAplicados(filtrosIniciales)
    setQuery('')
    setBusqueda('')
  }

  const aplicarFiltros = () => {
    if (filtros.categoria !== filtrosIniciales.categoria) contarFiltro(filtros.categoria)
    setFiltrosAplicados(filtros)
    setFiltrosAbiertos(false)
  }

  /* El vacío explica la causa real. Antes decía siempre "no hay lugares con
     ese nombre", aunque no hubieras escrito nada y el problema fueran los
     filtros. */
  const vacio = busqueda
    ? {
        titulo: `Nada con “${busqueda}”`,
        texto: conFiltros
          ? 'No encontramos ese lugar con los filtros que tienes puestos.'
          : 'Ningún lugar se llama así. Prueba con menos letras, o busca por tipo de lugar o zona en los filtros.',
      }
    : {
        titulo: 'Ningún lugar pasa esos filtros',
        texto: 'Afloja alguno y vuelve a mirar.',
      }

  return (
    <section className="busqueda">
      <header className="busqueda-header">
        <button
          className="busqueda-volver"
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Volver"
        >
          <ArrowLeft size={19} strokeWidth={2.2} />
        </button>
        <div className="busqueda-header-textos">
          <span className="busqueda-eyebrow">Explora Citaly</span>
          <h1>Buscar lugares</h1>
        </div>
      </header>

      <div className="busqueda-barra-wrap">
        <form
          className="busqueda-barra"
          onSubmit={(e) => {
            e.preventDefault()
            buscarYa()
          }}
        >
          <Search size={18} strokeWidth={2.2} className="busqueda-barra-lupa" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nombre, tipo de lugar, zona o servicio"
            aria-label="Buscar lugares"
            enterKeyHint="search"
          />
          {query ? (
            <button
              className="busqueda-limpiar"
              type="button"
              onClick={() => setQuery('')}
              aria-label="Borrar lo escrito"
            >
              <X size={16} strokeWidth={2.4} />
            </button>
          ) : null}
          <button
            className={`busqueda-filtros${conFiltros ? ' busqueda-filtros--activos' : ''}`}
            type="button"
            onClick={() => setFiltrosAbiertos(true)}
            aria-label={conFiltros ? `Filtros, ${chips.length} activos` : 'Abrir filtros'}
          >
            <SlidersHorizontal size={17} strokeWidth={2.2} />
            {conFiltros ? <span className="busqueda-filtros-punto" aria-hidden="true" /> : null}
          </button>
        </form>

        {chips.length > 0 && (
          <div className="busqueda-chips" aria-label="Filtros activos">
            {chips.map((chip) => (
              <button
                key={chip.campo}
                type="button"
                className="busqueda-chip"
                onClick={() => quitarChip(chip)}
                aria-label={`Quitar filtro ${chip.texto}`}
              >
                {chip.texto}
                <X size={12} strokeWidth={3} aria-hidden="true" />
              </button>
            ))}
            <button type="button" className="busqueda-chip busqueda-chip--limpiar" onClick={limpiarTodo}>
              Limpiar
            </button>
          </div>
        )}
      </div>

      <div className="busqueda-cuerpo">
        {!hayAlgo && !tecleando ? (
          <section className="busqueda-inicio">
            <header className="busqueda-seccion-cabecera">
              <div>
                <span className="busqueda-eyebrow">Por dónde empezar</span>
                <h2>¿Qué te apetece?</h2>
              </div>
            </header>
            <p className="busqueda-inicio-texto">Escribe un nombre, una zona o un servicio, o toca un tipo de lugar.</p>
            <div className="busqueda-inicio-categorias">
              {categorias.map(([cat, n]) => (
                <button key={cat} type="button" className="busqueda-categoria" onClick={() => buscarCategoria(cat)}>
                  {cat}
                  <small>{n}</small>
                </button>
              ))}
            </div>
          </section>
        ) : (
        <section className="busqueda-resultados">
          <header className="busqueda-seccion-cabecera">
            <div>
              <span className="busqueda-eyebrow">
                {busqueda ? `Resultados para “${busqueda}”` : 'Con tus filtros'}
              </span>
              <h2>Lo que encontramos</h2>
            </div>
            {/* El contador se calla mientras escribes: antes enseñaba el número
                de la búsqueda anterior como si fuera el de la nueva. */}
            {!tecleando && !buscandoServidor && !fallo ? (
              <span className="busqueda-cuenta">{resultados.length}</span>
            ) : null}
          </header>

          {fallo ? (
            <div className="busqueda-estado">
              <TalyMomento
                ilustracion={<img src={talySinResultados} alt="" />}
                titulo="No pudimos buscar"
                texto="Parece que la conexión falló. Vuelve a intentarlo en un momento."
                accion="Intentar otra vez"
                onAccion={() => setIntento((n) => n + 1)}
              />
            </div>
          ) : tecleando || buscandoServidor ? (
            <div className="busqueda-estado">
              <TalyMomento
                ilustracion={<img src={talyBuscando} alt="" />}
                titulo="Buscando lugares..."
                texto="Un segundo, que Taly revisa los nombres."
              />
            </div>
          ) : resultados.length ? (
            <div className="busqueda-grid">
              {resultados.map((local) => (
                <TarjetaLocal key={local.id} {...local} />
              ))}
            </div>
          ) : (
            <div className="busqueda-estado">
              <TalyMomento
                ilustracion={<img src={talySinResultados} alt="Taly no encontró resultados" />}
                titulo={vacio.titulo}
                texto={vacio.texto}
                accion={conFiltros ? 'Quitar los filtros' : 'Empezar de nuevo'}
                onAccion={limpiarTodo}
                accionSecundaria="Ajustar filtros"
                onAccionSecundaria={() => setFiltrosAbiertos(true)}
              />
            </div>
          )}
        </section>
        )}

        {/* Las filas de abajo: cada una con su criterio y sin repetir ningún
            local, ni entre ellas ni con los resultados de arriba. */}
        {filas.map((fila) => (
          <section key={fila.id} className="busqueda-fila">
            <header className="busqueda-seccion-cabecera">
              <div>
                <span className="busqueda-eyebrow">
                  <fila.icono size={12} strokeWidth={2.4} aria-hidden="true" />
                  {fila.eyebrow}
                </span>
                <h2>{fila.titulo}</h2>
              </div>
              <span className="busqueda-cuenta busqueda-cuenta--suave">{fila.locales.length}</span>
            </header>
            <CarruselLocales
              locales={fila.locales}
              onSelect={(local) => navigate(`/local/${local.id}`)}
              etiqueta={fila.titulo}
            />
          </section>
        ))}
      </div>

      {filtrosAbiertos && (
        <PanelFiltros
          filtros={filtros}
          setFiltros={setFiltros}
          locales={locales}
          onClose={() => setFiltrosAbiertos(false)}
          onApply={aplicarFiltros}
        />
      )}
    </section>
  )
}

export default Busqueda
