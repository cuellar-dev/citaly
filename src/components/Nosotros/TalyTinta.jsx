import { useRef } from 'react'
import { TINTA as T, useHervor, useIdSvg } from './tinta.js'
import { FiltroPulso } from './PiezasTinta.jsx'
import { ORIGEN } from './talyMovimientos.js'

/* Taly a tinta, en grande y por piezas.

   Es el dibujo de taly-a-mano.svg partido para poder moverlo: patas, torso,
   (el Taly de 2026-11-30: menos gordo, menos alto y ojo de pastilla; las
   coordenadas salen de video/propuestas/taly-nuevo/deformar.js)
   ala, ojo... cada pieza lleva data-parte="..." y las animaciones de la
   página la buscan por ahí. Encima, poses nuevas que no existían:

     posado    el de siempre
     volando   patas recogidas, ala alzada y la segunda ala asomando detrás
     dormido   ojo cerrado (con 'zz' y 'nido' en extras queda en su nido)
     feliz     ojo en arco, de contento

   extras: 'sobre' (una cita en el pico), 'lupa', 'zz', 'nido'.

   Las piezas ocultas por pose se renderizan igual, solo escondidas: así una
   animación puede despertar a Taly o hacerle alzar el vuelo sin re-render. */

const CUERPO =
  'M176.5 140 C214.1 124 243.2 148.4 246 186 C246.6 214.2 268.3 224.5 279 249.2 C294.2 284.6 265.3 318.6 200 320 C134.7 325.4 107.3 287.3 122.5 249.2 C130.9 221.9 154.4 211.3 154.9 178.5 C154.9 159.7 162.4 146.6 176.5 140 Z'
const BARRIGA =
  'M203.8 241.1 C242.5 238.3 279 256 272.9 290.1 C266.8 318.6 227.3 328.1 192.4 317.3 C224.3 303.7 233.4 269.6 203.8 241.1 Z'
const ALA =
  'M149.9 234.3 C172.4 222.8 213.7 230.2 227.3 258.8 C215.2 288.7 169.6 292.8 145.3 269.6 C137.7 257.4 139.2 243.8 149.9 234.3 Z'
const ALA_TRASERA =
  'M175.6 229.1 C153.1 201 123 165.3 78 150.3 C93 176.6 91.1 187.9 106.2 202.9 C85.6 202.9 82.4 212.8 106.2 221.9 C133.2 231.5 155.9 238.3 174.2 241.1 Z'
const COPETE_LINEA =
  'M170 146.6 C158.7 125.9 162.4 109 175.6 99.6 C179.3 114.7 188.7 118.4 192.5 131.6 C198.1 118.4 205.6 114.7 213.1 112.8 C213.1 127.8 203.8 139.1 196.2 146.6'
const COPETE = `${COPETE_LINEA} Z`
const PICO_LINEA = 'M243.2 165.3 C263.8 165.3 284.5 174.7 293.9 186 C277 197.3 258.2 201 244.1 197.3'
const PICO = `${PICO_LINEA} Z`
const PATA_IZQ = 'M183.3 317.3 L181.8 358 M181.8 358 L168.1 365 M181.8 358 L193.9 366'
const PATA_DER = 'M219.8 318 L221.3 358 M221.3 358 L207.6 366 M221.3 358 L233.4 365'

function TalyTinta({
  pose = 'posado',
  extras = [],
  className = '',
  semilla = 7,
  hervir = true,
  titulo,
  ...resto
}) {
  const ref = useRef(null)
  const id = useIdSvg('taly-tinta')
  useHervor(ref, hervir)

  const volando = pose === 'volando'
  const dormido = pose === 'dormido'
  const feliz = pose === 'feliz'
  const ojoAbierto = !dormido && !feliz
  const tiene = (x) => extras.includes(x)
  const oculto = (si) => (si ? undefined : { visibility: 'hidden', opacity: 0 })

  return (
    <svg
      ref={ref}
      className={`taly-tinta ${className}`.trim()}
      viewBox="0 0 400 400"
      overflow="visible"
      role={titulo ? 'img' : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
      focusable="false"
      {...resto}
    >
      <defs>
        <FiltroPulso id={id} escala={5} frecuencia={0.035} semilla={semilla} />
        <clipPath id={`${id}-dentro`}>
          <path d={CUERPO} />
        </clipPath>
      </defs>

      <g filter={`url(#${id})`} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* Sombrita a garabato. Al volar se va. */}
        <g data-parte="sombra" style={oculto(!volando && !tiene('nido'))}>
          <path d="M139.2 372 C169.6 380 238 380 269.9 371" stroke={T.tinta} strokeOpacity=".35" strokeWidth="5" />
          <path d="M154.4 380 C184.8 386 226.6 386 253.2 380" stroke={T.tinta} strokeOpacity=".2" strokeWidth="4" />
        </g>

        {/* La segunda ala, la del otro lado, solo asoma en vuelo. */}
        <g data-parte="ala-trasera" style={oculto(volando)}>
          <path d={ALA_TRASERA} fill={T.alaOscura} transform="translate(4 3)" />
          <path d={ALA_TRASERA} stroke={T.tinta} strokeWidth="4" />
          <path d="M161.1 226.2 C135.6 209.8 115.5 191.6 96.7 180.4 M154.4 231.5 C135.8 223.6 119 220 110 217.9" stroke={T.menta} strokeOpacity=".6" strokeWidth="3" />
        </g>

        <g data-parte="patas">
          <g data-parte="pata-izq" transform={volando ? `rotate(38 ${ORIGEN.caderaIzq})` : undefined}>
            <path d={PATA_IZQ} stroke={T.tinta} strokeWidth="13" />
            <path d={PATA_IZQ} stroke={T.mostaza} strokeWidth="6" />
          </g>
          <g data-parte="pata-der" transform={volando ? `rotate(32 ${ORIGEN.caderaDer})` : undefined}>
            <path d={PATA_DER} stroke={T.tinta} strokeWidth="13" />
            <path d={PATA_DER} stroke={T.mostaza} strokeWidth="6" />
          </g>
        </g>

        <g data-parte="torso">
          {/* Rellenos, corridos del contorno como pintados a mano. */}
          <g transform="translate(4 3)">
            <path d={CUERPO} fill={T.menta} />
            <g clipPath={`url(#${id}-dentro)`}>
              <path d={BARRIGA} fill={T.barriga} />
              <g stroke={T.puntada} strokeWidth="4">
                <path d="M230.4 265.6 L237.2 267.6 M241 276.4 L247.9 277.8 M224.3 283.3 L231.1 285.3 M238 292.1 L244.8 292.8 M224.3 299.6 L231.1 300.9 M247.1 264.2 L253.2 266.9" />
              </g>
              <g stroke="#2fbda8" strokeWidth="4">
                <path d="M139.2 253.3 L137 259.4 M130.1 269 L128.6 275.1 M137.7 287.3 L139.2 292.8 M151.4 302.3 L154.4 307.1" />
                <path d="M177.5 154.1 L185 156.9 M194.4 144.7 L202.8 145.6 M211.3 148.4 L218.8 151.3 M171.8 176.6 L178.4 174.7 M170 199.1 L173.9 205.6 M189.4 215.5 L195.6 217.3" />
                <path d="M251.7 235.6 L248.6 241.1 M263.8 250.6 L259.3 254.7 M269.9 266.9 L263.8 269.6" />
              </g>
            </g>
            <path d={COPETE} fill={T.mostaza} />
            <path d={PICO} fill={T.mostaza} />
          </g>

          {/* Contornos: dos pasadas, como repasado. */}
          <path d={CUERPO} stroke={T.tinta} strokeWidth="5" />
          <path d={CUERPO} stroke={T.tinta} strokeWidth="2" strokeOpacity=".45" transform="translate(-2 -2) rotate(.6 200 231.5)" />
          <path d={COPETE_LINEA} stroke={T.tinta} strokeWidth="4" />
          <path d={PICO_LINEA} stroke={T.tinta} strokeWidth="4" />
          <path d="M246.9 186 C262 186 277 186 292 186" stroke={T.tinta} strokeWidth="3" />

          {/* Ojos: abierto, cerrado (dormido) y en arco (feliz). */}
          <g data-parte="ojo" style={oculto(ojoAbierto)}>
            <g data-parte="pupila">
              <ellipse cx="222.5" cy="169.1" rx="6.9" ry="15.6" fill={T.tinta} />
              <circle cx="224.7" cy="161.7" r="3.2" fill={T.crema} />
            </g>
          </g>
          <g data-parte="ojo-cerrado" style={oculto(dormido)}>
            <path d="M205.6 168.2 C215.5 179.4 232.4 179.4 242.2 168.2" stroke={T.tinta} strokeWidth="5" />
            <path d="M208.4 151.3 C218.3 145.6 232.4 145.6 240.8 151.3" stroke={T.tinta} strokeWidth="2.5" strokeOpacity=".6" />
          </g>
          <g data-parte="ojo-feliz" style={oculto(feliz)}>
            <path d="M205.6 173.8 C212.7 154.1 235.2 154.1 242.2 173.8" stroke={T.tinta} strokeWidth="5" />
          </g>

          {/* El ala va encima del cuerpo y gira desde el hombro. */}
          <g data-parte="ala" transform={volando ? `rotate(-62 ${ORIGEN.hombro})` : undefined}>
            <path d={ALA} fill={T.ala} transform="translate(4 3)" />
            <g stroke={T.menta} strokeWidth="4" transform="translate(4 3)">
              <path d="M160.5 243.8 C178.7 237 200 241.1 212.2 253.3" />
              <path d="M155.9 256 C175.7 250.6 195.4 254.7 210.6 264.2" />
              <path d="M157.5 268.3 C174.2 265.6 190.9 269.6 201.5 276.4" />
            </g>
            <path d={ALA} stroke={T.tinta} strokeWidth="4" />
            <path d="M169.6 262.8 C181.8 261.5 193.9 265.6 203 272.4" stroke={T.tinta} strokeWidth="2.5" strokeOpacity=".5" />
          </g>

          {/* Una cita en el pico: el sobre, con su sello de mostaza. */}
          <g data-parte="sobre" style={oculto(tiene('sobre'))} transform="translate(318.3 197.3) rotate(12)">
            <path d="M-36 -24 L36 -26 L38 22 L-36 24 Z" fill={T.crema} transform="translate(3 2)" />
            <path d="M-36 -24 L36 -26 L38 22 L-36 24 Z" stroke={T.tinta} strokeWidth="4" />
            <path d="M-36 -24 L1 4 L36 -26" stroke={T.tinta} strokeWidth="3.5" />
            <circle cx="1" cy="4" r="8" fill={T.mostaza} stroke={T.tinta} strokeWidth="3" />
          </g>

          {/* La lupa de buscar sitio, sujeta con el ala. */}
          <g data-parte="lupa" style={oculto(tiene('lupa'))} transform="translate(247.1 273.7) scale(.85) translate(-262 -262)">
            <path d="M262 262 L222 306" stroke={T.tinta} strokeWidth="18" />
            <path d="M262 262 L222 306" stroke={T.mostaza} strokeWidth="9" />
            <circle cx="296" cy="226" r="40" fill={T.barriga} fillOpacity=".35" stroke={T.tinta} strokeWidth="9" />
            <circle cx="296" cy="226" r="40" stroke={T.crema} strokeWidth="3" strokeOpacity=".9" />
            <path d="M276 206 C284 198 296 196 306 200" stroke={T.crema} strokeWidth="4" />
          </g>
        </g>

        <g data-parte="zz" style={oculto(tiene('zz'))} transform="translate(-6 56)">
          <path data-z d="M290 78 L314 78 L290 102 L314 102" stroke={T.barriga} strokeWidth="5" />
          <path data-z d="M326 40 L344 40 L326 58 L344 58" stroke={T.barriga} strokeWidth="4" />
        </g>

        {/* El nido, delante de las patas: Taly se hunde en él. */}
        <g data-parte="nido" style={oculto(tiene('nido'))}>
          <path d="M101.3 307.8 C107.3 396 292.7 396 300.3 307.8 C257.7 333.6 145.3 333.6 101.3 307.8 Z" fill="#c99a3a" transform="translate(4 3)" />
          <path d="M101.3 307.8 C107.3 396 292.7 396 300.3 307.8 C257.7 333.6 145.3 333.6 101.3 307.8 Z" stroke={T.tinta} strokeWidth="5" />
          <g stroke={T.tinta} strokeWidth="3" strokeOpacity=".7">
            <path d="M121 333.6 C162 355.3 238 358 280.5 330.9" />
            <path d="M131.6 362 C177.2 374 227.3 374 268.4 360" />
            <path d="M111.9 317.3 L137.7 349.9 M154.4 325.4 L177.2 366 M200 330.9 L212.2 372 M247.1 325.4 L238 368 M285.1 315.9 L268.4 349.9" />
          </g>
          <path d="M98.2 309.1 C86.1 299.6 93.7 292.8 105.8 300.9 M303.3 309.1 C315.5 299.6 309.4 292.8 295.7 300.9" stroke={T.tinta} strokeWidth="4" />
        </g>
      </g>
    </svg>
  )
}

export default TalyTinta
