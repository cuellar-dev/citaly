/* El esquema del catálogo de trabajos (docs/catalogo.md §4).

   El dueño nunca escribe CSS ni HTML: elige opciones, y cada opción es un
   valor de una lista cerrada. Este archivo ES esa lista. normalizarCatalogo()
   descarta todo lo que no esté aquí y rellena lo que falte con el valor por
   defecto, así que cualquier catálogo que llegue (de la demo, del servidor o
   manipulado) sale limpio. El servidor tendrá una copia de estas mismas
   reglas para rechazar lo que no cumpla.

   Añadir una opción = una línea aquí + su clase en catalogo.css. */

export const VERSION_CATALOGO = 1

/* ---------- Ambiente (todo el catálogo) ---------- */

/* Cada ambiente trae su paleta base. El texto se calcula del fondo. */
export const AMBIENTES = {
  claro: { nombre: 'Claro', fondo: '#f7f4ee', superficie: '#ffffff', acento: '#0f766e' },
  tinta: { nombre: 'Tinta', fondo: '#0e0f10', superficie: '#1a1c1e', acento: '#e11d48' },
  pastel: { nombre: 'Pastel', fondo: '#fbeff3', superficie: '#fff8fa', acento: '#db2777' },
  editorial: { nombre: 'Editorial', fondo: '#efe9df', superficie: '#f8f4ec', acento: '#1c1917' },
  neon: { nombre: 'Neón suave', fondo: '#120f1f', superficie: '#1d1830', acento: '#a78bfa' },
  natural: { nombre: 'Natural', fondo: '#eef0e6', superficie: '#f8f9f2', acento: '#4d7c0f' },
}

/* Degradados de catálogo: el dueño elige el id, nosotros escribimos el CSS. */
export const DEGRADADOS = {
  /* `abajo`: el color del final del degradado (con él se funde la barra de
   reservar, que va pegada abajo; el fondo va fijo a la pantalla). */
  atardecer: { nombre: 'Atardecer', css: 'linear-gradient(160deg, #ffd6a5 0%, #fdafb3 45%, #c9a7eb 100%)', base: '#fdbfb0', abajo: '#c9a7eb' },
  oceano: { nombre: 'Océano', css: 'linear-gradient(165deg, #0b2a3c 0%, #0f4c5c 55%, #136f63 100%)', base: '#0f4c5c', abajo: '#136f63' },
  lavanda: { nombre: 'Lavanda', css: 'linear-gradient(170deg, #f3e8ff 0%, #e9d5ff 50%, #fce7f3 100%)', base: '#efdcfb', abajo: '#fce7f3' },
  carbon: { nombre: 'Carbón', css: 'radial-gradient(120% 80% at 50% 0%, #2a2d31 0%, #121315 60%, #0a0a0b 100%)', base: '#16181a', abajo: '#0a0a0b' },
  durazno: { nombre: 'Durazno', css: 'linear-gradient(170deg, #fff1e6 0%, #ffe0cc 60%, #ffd3c2 100%)', base: '#ffe4d4', abajo: '#ffd3c2' },
  bosque: { nombre: 'Bosque', css: 'linear-gradient(165deg, #1f2b22 0%, #2f4234 60%, #3d5643 100%)', base: '#2c3d31', abajo: '#3d5643' },
}

/* Texturas hechas solo con CSS (nada que descargar). %c = color de la trama. */
export const TEXTURAS = {
  papel: { nombre: 'Papel', capa: 'radial-gradient(circle at 20% 30%, %c 0 1px, transparent 1.5px) 0 0 / 7px 7px, radial-gradient(circle at 70% 80%, %c 0 1px, transparent 1.5px) 0 0 / 11px 11px' },
  grano: { nombre: 'Grano', capa: 'repeating-radial-gradient(circle at 0 0, transparent 0 2px, %c 2px 3px) 0 0 / 5px 5px' },
  puntos: { nombre: 'Puntos', capa: 'radial-gradient(%c 1.4px, transparent 1.6px) 0 0 / 18px 18px' },
  lineas: { nombre: 'Líneas', capa: 'repeating-linear-gradient(135deg, %c 0 1px, transparent 1px 14px)' },
}

export const TIPOS_FONDO = ['liso', 'degradado', 'textura', 'foto']

export const TIPOGRAFIAS = {
  moderna: { nombre: 'Moderna' },
  redonda: { nombre: 'Redonda' },
  editorial: { nombre: 'Editorial' },
  elegante: { nombre: 'Elegante' },
  maquina: { nombre: 'Máquina' },
  tinta: { nombre: 'Tinta' },
}

export const ESQUINAS = { rectas: 'Rectas', suaves: 'Suaves', redondas: 'Redondas' }
export const SEPARACIONES = { compacta: 'Compacta', normal: 'Normal', aireada: 'Aireada' }
export const POSICIONES_PORTADA = { arriba: 'Arriba', centro: 'Centro', abajo: 'Abajo' }

/* ---------- Bloques ---------- */

export const TIPOS_BLOQUE = {
  galeria: 'Galería',
  antesDespues: 'Antes / después',
  estilo: 'Estilo',
  proceso: 'Proceso',
}

export const DISPOSICIONES = {
  cuadricula2: 'Cuadrícula de 2',
  cuadricula3: 'Cuadrícula de 3',
  mosaico: 'Mosaico',
  carrusel: 'Carrusel',
  destacada: 'Una grande',
  tira: 'Tira',
}

export const MARCOS = { sin: 'Sin marco', fino: 'Fino', polaroid: 'Polaroid', sombra: 'Sombra', arco: 'Arco' }
export const PROPORCIONES = { cuadrada: 'Cuadrada', vertical: 'Vertical', horizontal: 'Horizontal', original: 'Original' }
export const FONDOS_BLOQUE = { heredar: 'Como el catálogo', superficie: 'Tarjeta', acento: 'Color de acento', invertido: 'Invertido' }
export const ALINEACIONES = { izquierda: 'Izquierda', centro: 'Centro' }
export const ANIMACIONES = { ninguna: 'Ninguna', aparecer: 'Aparecer', deslizar: 'Deslizar' }
export const ANCHOS = { normal: 'Normal', completo: 'A lo ancho' }

/* Valor numérico de cada proporción (alto / ancho) para pedir la foto justa. */
export const PROPORCION_NUM = { cuadrada: 1, vertical: 1.25, horizontal: 0.66, original: null }

/* ---------- Topes ---------- */

export const TOPES = {
  bloques: 20,
  fotos: 60,
  fotosPorBloque: 12,
  titulo: 60,
  texto: 600,
  frase: 80,
  tituloFoto: 60,
  etiquetas: 6,
  etiqueta: 20,
  referencias: 1,
}

/* ---------- Comprobaciones ---------- */

const HEX = /^#[0-9a-f]{6}$/i
/* Hosts de los que aceptamos fotos. Con backend solo será Cloudinary, y solo
   la carpeta del local (lo comprueba el servidor). */
const HOSTS_FOTO = ['res.cloudinary.com', 'images.unsplash.com']

export const esHex = (valor) => typeof valor === 'string' && HEX.test(valor)

const elegir = (valor, lista, porDefecto) =>
  typeof valor === 'string' && Object.hasOwn(lista, valor) ? valor : porDefecto

/** Texto plano recortado: sin etiquetas, con saltos de línea, con tope. */
export function textoPlano(valor, tope) {
  if (typeof valor !== 'string') return ''
  return valor.replace(/<[^>]*>/g, '').replace(/\r/g, '').trim().slice(0, tope)
}

/** URL de foto válida: https y de un host permitido. Si no, null. */
export function urlFotoSegura(valor) {
  if (typeof valor !== 'string') return null
  try {
    const url = new URL(valor)
    if (url.protocol !== 'https:' || !HOSTS_FOTO.includes(url.hostname)) return null
    return url.href
  } catch {
    return null
  }
}

/* ---------- Color ---------- */

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Luminancia relativa (WCAG), de 0 (negro) a 1 (blanco). */
export function luminancia(hex) {
  const [r, g, b] = rgb(hex).map((c) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contraste(a, b) {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

const TEXTO_CLARO = '#f7f5f2'
const TEXTO_OSCURO = '#17191a'

/** El color de texto que mejor se lee sobre `fondo`. El dueño no lo elige. */
export const textoSobre = (fondo) =>
  contraste(fondo, TEXTO_CLARO) >= contraste(fondo, TEXTO_OSCURO) ? TEXTO_CLARO : TEXTO_OSCURO

export const esOscuro = (hex) => luminancia(hex) < 0.2

/** Mezcla dos colores hex (t = 0 → a, t = 1 → b). */
export function mezclar(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)]
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * t))
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

/* ---------- Normalizar ---------- */

function normalizarFoto(foto) {
  if (!foto || typeof foto !== 'object') return null
  const url = urlFotoSegura(foto.url)
  if (!url || typeof foto.id !== 'string') return null
  return {
    id: foto.id.slice(0, 40),
    url,
    titulo: textoPlano(foto.titulo, TOPES.tituloFoto),
    servicioId: typeof foto.servicioId === 'string' ? foto.servicioId : null,
    etiquetas: (Array.isArray(foto.etiquetas) ? foto.etiquetas : [])
      .map((e) => textoPlano(e, TOPES.etiqueta))
      .filter(Boolean)
      .slice(0, TOPES.etiquetas),
    rol: foto.rol === 'antes' || foto.rol === 'despues' ? foto.rol : null,
    destacada: foto.destacada === true,
    disponible: typeof foto.disponible === 'boolean' ? foto.disponible : null,
    /* Solo en la demo: el «antes» es la misma foto de stock, apagada. */
    demoAntes: foto.demoAntes === true,
  }
}

function normalizarFondo(fondo, base) {
  const tipo = elegir(fondo?.tipo, Object.fromEntries(TIPOS_FONDO.map((t) => [t, 1])), 'liso')
  if (tipo === 'degradado') return { tipo, id: elegir(fondo.id, DEGRADADOS, 'carbon') }
  if (tipo === 'textura') {
    return { tipo, id: elegir(fondo.id, TEXTURAS, 'papel'), color: esHex(fondo.color) ? fondo.color : base }
  }
  if (tipo === 'foto') {
    const url = urlFotoSegura(fondo.url)
    return url ? { tipo, url } : { tipo: 'liso', color: base }
  }
  return { tipo: 'liso', color: esHex(fondo?.color) ? fondo.color : base }
}

function normalizarBloque(bloque, fotosPorId) {
  if (!bloque || typeof bloque !== 'object') return null
  const tipo = elegir(bloque.tipo, TIPOS_BLOQUE, null)
  if (!tipo) return null
  const fotos = (Array.isArray(bloque.fotos) ? bloque.fotos : [])
    .map((id) => fotosPorId.get(id))
    .filter(Boolean)
    .slice(0, TOPES.fotosPorBloque)
  if (!fotos.length) return null
  return {
    id: typeof bloque.id === 'string' ? bloque.id : `b-${Math.random().toString(36).slice(2, 8)}`,
    tipo,
    visible: bloque.visible !== false,
    titulo: textoPlano(bloque.titulo, TOPES.titulo),
    texto: textoPlano(bloque.texto, TOPES.texto),
    servicioId: typeof bloque.servicioId === 'string' ? bloque.servicioId : null,
    disposicion: elegir(bloque.disposicion, DISPOSICIONES, tipo === 'proceso' ? 'tira' : 'cuadricula2'),
    marco: elegir(bloque.marco, MARCOS, 'sin'),
    proporcion: elegir(bloque.proporcion, PROPORCIONES, 'cuadrada'),
    fondo: elegir(bloque.fondo, FONDOS_BLOQUE, 'heredar'),
    alineacion: elegir(bloque.alineacion, ALINEACIONES, 'izquierda'),
    animacion: elegir(bloque.animacion, ANIMACIONES, 'aparecer'),
    ancho: elegir(bloque.ancho, ANCHOS, 'normal'),
    fotos,
  }
}

/**
 * Deja un catálogo cualquiera en un estado seguro y completo.
 * Devuelve null si no hay nada que enseñar.
 */
export function normalizarCatalogo(crudo) {
  if (!crudo || typeof crudo !== 'object') return null

  const fotos = (Array.isArray(crudo.fotos) ? crudo.fotos : [])
    .map(normalizarFoto)
    .filter(Boolean)
    .slice(0, TOPES.fotos)
  const fotosPorId = new Map(fotos.map((f) => [f.id, f]))

  const a = crudo.ambiente ?? {}
  const base = elegir(a.base, AMBIENTES, 'claro')
  const paleta = AMBIENTES[base]
  const ambiente = {
    base,
    fondo: normalizarFondo(a.fondo, paleta.fondo),
    acento: esHex(a.acento) ? a.acento.toLowerCase() : paleta.acento,
    tipografia: elegir(a.tipografia, TIPOGRAFIAS, 'moderna'),
    esquinas: elegir(a.esquinas, ESQUINAS, 'suaves'),
    separacion: elegir(a.separacion, SEPARACIONES, 'normal'),
  }

  const p = crudo.portada ?? {}
  const fotoPortada = fotosPorId.get(p.foto) ?? null
  const portada = fotoPortada
    ? {
        foto: fotoPortada,
        frase: textoPlano(p.frase, TOPES.frase),
        posicion: elegir(p.posicion, POSICIONES_PORTADA, 'abajo'),
      }
    : null

  const bloques = (Array.isArray(crudo.bloques) ? crudo.bloques : [])
    .slice(0, TOPES.bloques)
    .map((b) => normalizarBloque(b, fotosPorId))
    .filter(Boolean)

  if (!bloques.length && !portada) return null

  /* Las fotos que se ven (de bloques visibles), en orden y sin repetir. */
  const vistas = new Map(portada ? [[portada.foto.id, portada.foto]] : [])
  for (const b of bloques) if (b.visible) for (const f of b.fotos) vistas.set(f.id, f)

  return { v: VERSION_CATALOGO, ambiente, portada, bloques, fotos: [...vistas.values()] }
}

/* ---------- De datos a CSS ---------- */

/** El color "real" del fondo, para calcular el texto encima. */
function colorDeFondo(fondo, ambienteBase) {
  if (fondo.tipo === 'liso' || fondo.tipo === 'textura') return fondo.color
  if (fondo.tipo === 'degradado') return DEGRADADOS[fondo.id].base
  /* Foto: lleva velo oscuro, así que el texto va claro. */
  if (fondo.tipo === 'foto') return '#141414'
  return AMBIENTES[ambienteBase].fondo
}

/**
 * Variables CSS del ambiente. Todo valor sale de las listas o es un hex
 * comprobado: nada del dueño llega al CSS sin pasar por aquí.
 */
export function varsAmbiente(ambiente) {
  const paleta = AMBIENTES[ambiente.base]
  const fondoColor = colorDeFondo(ambiente.fondo, ambiente.base)
  const oscuro = esOscuro(fondoColor)
  const texto = textoSobre(fondoColor)
  /* La superficie sigue al fondo elegido, no al ambiente, para no chocar. */
  const superficie = oscuro
    ? mezclar(fondoColor, '#ffffff', 0.07)
    : esOscuro(paleta.superficie)
      ? '#ffffff'
      : mezclar(paleta.superficie, '#ffffff', 0.4)
  /* El acento, si no se lee sobre el fondo, se acerca al texto hasta leerse. */
  let acento = ambiente.acento
  for (let t = 0.15; contraste(acento, fondoColor) < 3 && t <= 0.9; t += 0.15) {
    acento = mezclar(ambiente.acento, texto, t)
  }

  let fondoCss = fondoColor
  if (ambiente.fondo.tipo === 'degradado') fondoCss = DEGRADADOS[ambiente.fondo.id].css
  if (ambiente.fondo.tipo === 'textura') {
    const trama = oscuro ? 'rgb(255 255 255 / 0.06)' : 'rgb(0 0 0 / 0.07)'
    fondoCss = `${TEXTURAS[ambiente.fondo.id].capa.replaceAll('%c', trama)}, ${fondoColor}`
  }
  if (ambiente.fondo.tipo === 'foto') {
    /* La URL ya pasó por urlFotoSegura (https y host permitido). */
    fondoCss = `linear-gradient(rgb(10 10 12 / 0.72), rgb(10 10 12 / 0.82)), url("${encodeURI(ambiente.fondo.url)}") center / cover fixed`
  }

  /* El borde de abajo del fondo: con él se funde la barra de reservar. */
  const degradado = ambiente.fondo.tipo === 'degradado' ? DEGRADADOS[ambiente.fondo.id] : null

  return {
    '--cat-fondo': fondoCss,
    '--cat-fondo-color': fondoColor,
    '--cat-fondo-abajo': degradado?.abajo ?? fondoColor,
    '--cat-superficie': superficie,
    '--cat-texto': texto,
    '--cat-texto-suave': mezclar(texto, fondoColor, 0.35),
    '--cat-linea': mezclar(texto, fondoColor, 0.85),
    '--cat-acento': acento,
    '--cat-sobre-acento': textoSobre(acento),
    '--cat-invertido': texto,
    '--cat-sobre-invertido': fondoColor,
  }
}

/** Clases del ambiente (tipografía, esquinas, separación, tono). */
export function clasesAmbiente(ambiente) {
  const fondoColor = colorDeFondo(ambiente.fondo, ambiente.base)
  return [
    'catalogo',
    `catalogo--tipo-${ambiente.tipografia}`,
    `catalogo--esquinas-${ambiente.esquinas}`,
    `catalogo--sep-${ambiente.separacion}`,
    esOscuro(fondoColor) ? 'catalogo--oscuro' : 'catalogo--claro',
  ].join(' ')
}

/** Busca una foto por id en un catálogo ya normalizado. */
export const fotoDelCatalogo = (catalogo, id) => catalogo?.fotos.find((f) => f.id === id) ?? null

/** Nombre y precio del servicio enlazado a una foto o bloque. */
export function servicioDe(servicios, servicioId) {
  const s = servicioId ? servicios?.find((x) => x.id === servicioId) : null
  return s ? { id: s.id, nombre: s.nombre, precio: Number(s.precio) || 0 } : null
}

/** «Lo quiero así»: la reserva con esa foto de referencia (y su servicio ya marcado). */
export function rutaQuieroAsi(localId, foto) {
  const q = new URLSearchParams({ ref: foto.id })
  if (foto.servicioId) q.set('servicio', foto.servicioId)
  return `/local/${localId}/reservar-cita?${q}`
}

/** Los trabajos "sueltos": sin las fotos de antes/después (que son pareja). */
export const trabajosDe = (catalogo) => (catalogo?.fotos ?? []).filter((f) => !f.rol)
