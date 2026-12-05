/* Catálogos de trabajos de prueba (docs/catalogo.md).

   Con backend vendrán de GET /api/catalogo/local/:id (pendiente). Cada uno
   usa un ambiente distinto para ver cómo queda cada combinación.

   Las fotos son de stock (Unsplash). En antes/después no hay "antes" real:
   es la misma foto apagada (demoAntes), solo para ver la línea deslizante. */

const u = (id, ancho = 1000) => `https://images.unsplash.com/${id}?q=80&w=${ancho}&auto=format&fit=crop`

const TATUAJES = {
  lineaFina: u('photo-1542727365-19732a80dcfd'),
  manga: u('photo-1568515045052-f9a854d70bfd'),
  conTinta: u('photo-1475695752828-6d2b0a83cf8a'),
  tatuando: u('photo-1565058379802-bbe93b2f703a'),
  espalda: u('photo-1611501275019-9b5cda994e8d'),
  flores: u('photo-1598371839696-5c5bb00bdc28'),
}

const UNAS = {
  nude: u('photo-1610992015732-2449b76344bc'),
  lila: u('photo-1607779097040-26e80aa78e66'),
  corazones: u('photo-1519014816548-bf5fe059798b'),
  proceso: u('photo-1632345031435-8727f6897d53'),
  rosaFondo: u('photo-1604902396830-aca29e19b067'),
  esmaltes: u('photo-1599948128020-9a44505b0d1b'),
  colores: u('photo-1571290274554-6a2eaa771e5f'),
  almendra: u('photo-1612887390768-fb02affea7a6'),
  negras: u('photo-1604654894610-df63bc536371'),
  limando: u('photo-1522337660859-02fbefca4702'),
}

const BELLEZA = {
  ojo: u('photo-1487412947147-5cebf100ffc2'),
  mirada: u('photo-1588516903720-8ceb67f9ef84'),
  sonrisa: u('photo-1580489944761-15a19d654956'),
  pelirroja: u('photo-1529626455594-4ff0802cfb7e'),
  perfil: u('photo-1531123897727-8f129e1688ce'),
  serena: u('photo-1534528741775-53994a69daeb'),
  rojo: u('photo-1494790108377-be9c29b29330'),
  paleta: u('photo-1512496015851-a90fb38ba796'),
  brochas: u('photo-1526045478516-99145907023c'),
  rimel: u('photo-1631214540553-ff044a3ff1d4'),
  rizos: u('photo-1560869713-7d0a29430803'),
  peinando: u('photo-1562322140-8baeececf3df'),
  ondas: u('photo-1522337360788-8b13dee7a37e'),
  salon: u('photo-1560066984-138dadb4c035'),
}

export const TRABAJOS_DEMO = {
  /* ---------- Tatuajes: oscuro, rotundo ---------- */
  'tinta-negra-studio': {
    v: 1,
    ambiente: {
      base: 'tinta',
      fondo: { tipo: 'degradado', id: 'carbon' },
      acento: '#e11d48',
      tipografia: 'tinta',
      esquinas: 'rectas',
      separacion: 'normal',
    },
    portada: { foto: 'tn-manga', frase: 'Tinta fina, pulso firme.', posicion: 'abajo' },
    fotos: [
      { id: 'tn-manga', url: TATUAJES.manga, titulo: 'Manga japonesa', servicioId: 'tatuaje-mediano', etiquetas: ['Japonés', 'Manga'], destacada: true },
      { id: 'tn-fina', url: TATUAJES.lineaFina, titulo: 'Frase en línea fina', servicioId: 'tatuaje-pequeno', etiquetas: ['Línea fina', 'Letras'] },
      { id: 'tn-flores', url: TATUAJES.flores, titulo: 'Rama de peonías', servicioId: 'tatuaje-mediano', etiquetas: ['Botánico', 'Sombras'] },
      { id: 'tn-con-tinta', url: TATUAJES.conTinta, titulo: 'Manos y cuello', servicioId: 'tatuaje-mediano', etiquetas: ['Blackwork'] },
      { id: 'tn-espalda', url: TATUAJES.espalda, titulo: 'Espalda en negro y gris', servicioId: 'diseno-personalizado', etiquetas: ['Realismo', 'Gran formato'] },
      { id: 'tn-tatuando', url: TATUAJES.tatuando, titulo: 'Sesión en el estudio', servicioId: 'tatuaje-mediano', etiquetas: ['Proceso'] },
    ],
    bloques: [
      {
        id: 'tn-b1',
        tipo: 'estilo',
        titulo: 'Línea fina',
        texto: 'Trazos de una sola aguja, letras pequeñas y botánica delicada. Cicatriza limpio y envejece bien si se cuida el primer mes.',
        servicioId: 'tatuaje-pequeno',
        disposicion: 'destacada',
        proporcion: 'vertical',
        fotos: ['tn-fina', 'tn-flores', 'tn-con-tinta'],
      },
      {
        id: 'tn-b2',
        tipo: 'galeria',
        titulo: 'Lo último del estudio',
        disposicion: 'mosaico',
        proporcion: 'original',
        fotos: ['tn-espalda', 'tn-manga', 'tn-fina', 'tn-flores', 'tn-con-tinta', 'tn-tatuando'],
      },
      {
        id: 'tn-b3',
        tipo: 'proceso',
        titulo: 'Del boceto a la piel',
        texto: 'Así trabajamos una pieza grande: diseño a medida, sesión y resultado curado.',
        fondo: 'superficie',
        fotos: ['tn-tatuando', 'tn-manga', 'tn-espalda'],
      },
    ],
  },

  /* ---------- Uñas: pastel, redondo, alegre ---------- */
  'diva-nails': {
    v: 1,
    ambiente: {
      base: 'pastel',
      fondo: { tipo: 'degradado', id: 'lavanda' },
      acento: '#db2777',
      tipografia: 'redonda',
      esquinas: 'redondas',
      separacion: 'aireada',
    },
    portada: { foto: 'dn-almendra', frase: 'Uñas que dan ganas de mirarse las manos.', posicion: 'centro' },
    fotos: [
      { id: 'dn-almendra', url: UNAS.almendra, titulo: 'Almendra rosa', servicioId: 'unas-acrilicas', etiquetas: ['Almendra', 'Rosa'], destacada: true },
      { id: 'dn-almendra-antes', url: UNAS.almendra, titulo: 'Antes', rol: 'antes', demoAntes: true },
      { id: 'dn-almendra-despues', url: UNAS.almendra, titulo: 'Después', servicioId: 'unas-acrilicas', rol: 'despues' },
      { id: 'dn-lila', url: UNAS.lila, titulo: 'Lila con brillo', servicioId: 'manicura-basica', etiquetas: ['Lila', 'Corta'] },
      { id: 'dn-corazones', url: UNAS.corazones, titulo: 'Corazones de San Valentín', servicioId: 'diseno', etiquetas: ['Diseño', 'Rojo'] },
      { id: 'dn-rosa', url: UNAS.rosaFondo, titulo: 'Rosa chicle', servicioId: 'unas-acrilicas', etiquetas: ['Rosa'] },
      { id: 'dn-colores', url: UNAS.colores, titulo: 'Arcoíris', servicioId: 'diseno', etiquetas: ['Diseño', 'Colores'] },
      { id: 'dn-negras', url: UNAS.negras, titulo: 'Negro y oro', servicioId: 'diseno', etiquetas: ['Negro', 'Elegante'] },
      { id: 'dn-esmaltes', url: UNAS.esmaltes, titulo: 'Nuestros esmaltes', etiquetas: ['Colores'] },
    ],
    bloques: [
      {
        id: 'dn-b1',
        tipo: 'antesDespues',
        titulo: 'De uñas cansadas a esto',
        texto: 'Acrílicas en forma almendra, en una sola cita.',
        servicioId: 'unas-acrilicas',
        alineacion: 'centro',
        fotos: ['dn-almendra-antes', 'dn-almendra-despues'],
      },
      {
        id: 'dn-b2',
        tipo: 'galeria',
        titulo: 'Diseños de la semana',
        disposicion: 'cuadricula3',
        marco: 'polaroid',
        proporcion: 'cuadrada',
        alineacion: 'centro',
        fotos: ['dn-lila', 'dn-corazones', 'dn-rosa', 'dn-colores', 'dn-negras', 'dn-almendra'],
      },
      {
        id: 'dn-b3',
        tipo: 'estilo',
        titulo: 'Diseño a mano alzada',
        texto: 'Corazones, arcoíris, líneas finas… Tráenos una idea y la pintamos uña a uña.',
        servicioId: 'diseno',
        fondo: 'acento',
        disposicion: 'carrusel',
        proporcion: 'vertical',
        fotos: ['dn-corazones', 'dn-colores', 'dn-negras'],
      },
      {
        id: 'dn-b4',
        tipo: 'galeria',
        titulo: 'Colores que tenemos',
        disposicion: 'tira',
        marco: 'arco',
        proporcion: 'vertical',
        fotos: ['dn-esmaltes', 'dn-rosa', 'dn-lila'],
      },
    ],
  },

  /* ---------- Uñas: natural, papel, editorial ---------- */
  'esmalte-perfecto': {
    v: 1,
    ambiente: {
      base: 'natural',
      fondo: { tipo: 'textura', id: 'papel', color: '#eef0e6' },
      acento: '#4d7c0f',
      tipografia: 'editorial',
      esquinas: 'suaves',
      separacion: 'normal',
    },
    portada: { foto: 'ep-nude', frase: 'Manicura tranquila, sin prisas.', posicion: 'abajo' },
    fotos: [
      { id: 'ep-nude', url: UNAS.nude, titulo: 'Nude natural', servicioId: 'manicura-basica', etiquetas: ['Nude', 'Natural'], destacada: true },
      { id: 'ep-limando', url: UNAS.limando, titulo: 'Manicura completa', servicioId: 'manicura-basica', etiquetas: ['Cuidado'] },
      { id: 'ep-proceso', url: UNAS.proceso, titulo: 'Preparando la uña', servicioId: 'manicura-basica' },
      { id: 'ep-lila', url: UNAS.lila, titulo: 'Lila suave', servicioId: 'manicura-basica', etiquetas: ['Lila'] },
      { id: 'ep-nude-antes', url: UNAS.nude, rol: 'antes', demoAntes: true },
      { id: 'ep-nude-despues', url: UNAS.nude, rol: 'despues', servicioId: 'manicura-basica' },
      { id: 'ep-esmaltes', url: UNAS.esmaltes, titulo: 'Esmaltes veganos', etiquetas: ['Colores'] },
    ],
    bloques: [
      {
        id: 'ep-b1',
        tipo: 'galeria',
        titulo: 'Trabajos recientes',
        disposicion: 'destacada',
        marco: 'fino',
        proporcion: 'cuadrada',
        fotos: ['ep-nude', 'ep-lila', 'ep-limando', 'ep-esmaltes'],
      },
      {
        id: 'ep-b2',
        tipo: 'antesDespues',
        titulo: 'Una manicura, la diferencia',
        servicioId: 'manicura-basica',
        fondo: 'superficie',
        fotos: ['ep-nude-antes', 'ep-nude-despues'],
      },
      {
        id: 'ep-b3',
        tipo: 'proceso',
        titulo: 'Cómo la hacemos',
        fotos: ['ep-limando', 'ep-proceso', 'ep-nude'],
      },
    ],
  },

  /* ---------- Pelo, cejas y maquillaje: editorial, elegante ---------- */
  'glam-studio': {
    v: 1,
    ambiente: {
      base: 'editorial',
      fondo: { tipo: 'liso', color: '#efe9df' },
      acento: '#9a3412',
      tipografia: 'elegante',
      esquinas: 'rectas',
      separacion: 'aireada',
    },
    portada: { foto: 'gs-serena', frase: 'Cejas, pelo y maquillaje con mirada propia.', posicion: 'arriba' },
    fotos: [
      { id: 'gs-serena', url: BELLEZA.serena, titulo: 'Look natural', servicioId: 'peinado', destacada: true },
      { id: 'gs-ojo-antes', url: BELLEZA.ojo, titulo: 'Antes', rol: 'antes', demoAntes: true },
      { id: 'gs-ojo-despues', url: BELLEZA.ojo, titulo: 'Después', rol: 'despues', etiquetas: ['Cejas', 'Laminado'] },
      { id: 'gs-mirada', url: BELLEZA.mirada, titulo: 'Cejas laminadas', etiquetas: ['Cejas', 'Laminado'] },
      { id: 'gs-sonrisa', url: BELLEZA.sonrisa, titulo: 'Diseño de cejas', etiquetas: ['Cejas'] },
      { id: 'gs-perfil', url: BELLEZA.perfil, titulo: 'Cejas definidas', etiquetas: ['Cejas'] },
      { id: 'gs-rimel', url: BELLEZA.rimel, titulo: 'Lifting de pestañas', etiquetas: ['Pestañas'] },
      { id: 'gs-pelirroja', url: BELLEZA.pelirroja, titulo: 'Cobrizo luminoso', servicioId: 'tinte-completo', etiquetas: ['Color', 'Cobrizo'] },
      { id: 'gs-rojo', url: BELLEZA.rojo, titulo: 'Ondas suaves', servicioId: 'peinado', etiquetas: ['Peinado'] },
      { id: 'gs-ondas', url: BELLEZA.ondas, titulo: 'Ondas al agua', servicioId: 'peinado', etiquetas: ['Peinado', 'Ondas'] },
      { id: 'gs-rizos', url: BELLEZA.rizos, titulo: 'Rizos con tenacilla', servicioId: 'peinado', etiquetas: ['Peinado'] },
      { id: 'gs-peinando', url: BELLEZA.peinando, titulo: 'Secado y forma', servicioId: 'corte-dama' },
      { id: 'gs-paleta', url: BELLEZA.paleta, titulo: 'Maquillaje de noche', etiquetas: ['Maquillaje'] },
    ],
    bloques: [
      {
        id: 'gs-b1',
        tipo: 'antesDespues',
        titulo: 'Laminado de cejas',
        texto: 'Desliza para ver el cambio. Dura de 6 a 8 semanas.',
        alineacion: 'centro',
        fotos: ['gs-ojo-antes', 'gs-ojo-despues'],
      },
      {
        id: 'gs-b2',
        tipo: 'estilo',
        titulo: 'Cejas con forma propia',
        texto: 'Medimos tu cara, diseñamos la forma y la fijamos. Sin tatuar, sin dolor.',
        disposicion: 'cuadricula3',
        proporcion: 'vertical',
        fondo: 'invertido',
        fotos: ['gs-mirada', 'gs-sonrisa', 'gs-perfil', 'gs-rimel', 'gs-serena', 'gs-pelirroja'],
      },
      {
        id: 'gs-b3',
        tipo: 'galeria',
        titulo: 'Peinados y color',
        disposicion: 'mosaico',
        marco: 'sombra',
        proporcion: 'original',
        fotos: ['gs-pelirroja', 'gs-rojo', 'gs-ondas', 'gs-rizos', 'gs-paleta'],
      },
      {
        id: 'gs-b4',
        tipo: 'proceso',
        titulo: 'Ondas al agua, paso a paso',
        fotos: ['gs-peinando', 'gs-rizos', 'gs-ondas'],
      },
    ],
  },

  /* ---------- Tatuajes: neón, foto de fondo, máquina ---------- */
  'aguja-sagrada': {
    v: 1,
    ambiente: {
      base: 'neon',
      fondo: { tipo: 'foto', url: TATUAJES.espalda },
      acento: '#a78bfa',
      tipografia: 'maquina',
      esquinas: 'suaves',
      separacion: 'compacta',
    },
    portada: { foto: 'as-con-tinta', frase: 'Arte en la piel desde 2015', posicion: 'centro' },
    fotos: [
      { id: 'as-con-tinta', url: TATUAJES.conTinta, titulo: 'Blackwork completo', servicioId: 'tatuaje-mediano', etiquetas: ['Blackwork'] },
      { id: 'as-flores', url: TATUAJES.flores, titulo: 'Botánico en sombras', servicioId: 'tatuaje-mediano', etiquetas: ['Botánico'], disponible: true },
      { id: 'as-fina', url: TATUAJES.lineaFina, titulo: 'Microlettering', servicioId: 'tatuaje-pequeno', etiquetas: ['Línea fina'], disponible: true },
      { id: 'as-manga', url: TATUAJES.manga, titulo: 'Manga en curso', servicioId: 'diseno-personalizado', etiquetas: ['Japonés'] },
      { id: 'as-espalda', url: TATUAJES.espalda, titulo: 'Pieza de espalda', servicioId: 'diseno-personalizado', etiquetas: ['Gran formato'], disponible: false },
    ],
    bloques: [
      {
        id: 'as-b1',
        tipo: 'galeria',
        titulo: 'Piezas',
        disposicion: 'cuadricula2',
        marco: 'arco',
        proporcion: 'vertical',
        alineacion: 'centro',
        fotos: ['as-con-tinta', 'as-flores', 'as-fina', 'as-manga'],
      },
      {
        id: 'as-b2',
        tipo: 'estilo',
        titulo: 'Gran formato',
        texto: 'Espaldas, mangas y piernas. Lo planificamos juntos por sesiones.',
        servicioId: 'diseno-personalizado',
        fondo: 'superficie',
        disposicion: 'destacada',
        proporcion: 'horizontal',
        fotos: ['as-espalda', 'as-manga', 'as-con-tinta'],
      },
    ],
  },
}

/** Cuántas fotos se ven en cada catálogo de prueba (para la insignia de Descubre). */
export const CUENTA_TRABAJOS_DEMO = Object.fromEntries(
  Object.entries(TRABAJOS_DEMO).map(([id, c]) => {
    const sueltas = new Set(c.fotos.filter((f) => !f.rol).map((f) => f.id))
    return [id, new Set(c.bloques.flatMap((b) => b.fotos).filter((f) => sueltas.has(f))).size]
  }),
)
