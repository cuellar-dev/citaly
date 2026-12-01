import { describe, expect, it } from 'vitest'
import { dimensiones, fueraDelLocal, validarPlano } from './modelo.js'
import { asignarSolo, aforoDe, cabeGrupo, casoDe, estadoAforo, opcionesParaDueno, simularTurno } from './reserva.js'

/* Sala pequeña: dos mesas de 4 (desde 2, hasta 6), una de 2 y una «solo en
   el local». A y B se pueden juntar. */
const mesa = (id, x, cap, extra = {}) => ({ id, tipo: 'mesa-cuadrada', piso: 'p0', x, y: 2, w: 4, h: 4, nombre: id, cap, online: true, rasgos: [], ...extra })
const plano = validarPlano({
  tamano: 'mediano',
  pisos: [{ id: 'p0', nombre: 'Planta baja' }],
  piezas: [
    mesa('A', 2, { min: 2, normal: 4, max: 6 }),
    mesa('B', 8, { min: 2, normal: 4, max: 6 }, { rasgos: ['ventana'] }),
    mesa('C', 14, { min: 1, normal: 2, max: null }),
    mesa('L', 20, { min: 2, normal: 4, max: null }, { online: false }),
  ],
  juntas: [{ mesas: ['A', 'B'] }],
})

describe('partes aparte', () => {
  it('cada parte guarda su tamaño y forma, y sus piezas se miden con ellos', () => {
    const p = validarPlano({
      tamano: 'grande',
      pisos: [
        { id: 'p0', nombre: 'Planta baja' },
        { id: 'atras', nombre: 'Zona de atrás', parte: true, tamano: 'pequeno', forma: { tipo: 'rect' } },
        { id: 'x1', parte: true },
        { id: 'x2', parte: true },
        { id: 'x3', parte: true },
      ],
      piezas: [mesa('Z', 50, { min: 2, normal: 4, max: null }, { piso: 'atras', x: 50 })],
    })
    expect(p.pisos.filter((x) => x.parte)).toHaveLength(3)
    expect(p.pisos[1]).toMatchObject({ nombre: 'Zona de atrás', parte: true, tamano: 'pequeno' })
    expect(dimensiones(p, 'atras').ancho).toBe(32)
    expect(fueraDelLocal(p, p.piezas[0])).toBe(true)
  })
})

describe('casoDe', () => {
  it('clasifica el grupo frente a la mesa', () => {
    expect(casoDe(plano, 4, ['A'])).toBe('justa')
    expect(casoDe(plano, 3, ['A'])).toBe('menos')
    expect(casoDe(plano, 5, ['A'])).toBe('mas')
    expect(casoDe(plano, 1, ['A'])).toBe('bajo')
    expect(casoDe(plano, 7, ['A'])).toBe(null)
    expect(casoDe(plano, 9, ['A', 'B'])).toBe('juntas')
  })
})

describe('opcionesParaDueno', () => {
  it('sugiere la más justa y respeta lo que pidió el cliente', () => {
    expect(opcionesParaDueno(plano, 2, new Set())[0].ids).toEqual(['C'])
    expect(opcionesParaDueno(plano, 4, new Set(), { preferencias: ['ventana'] })[0].ids).toEqual(['B'])
  })
  it('para un grupo grande ofrece las juntas', () => {
    const [op] = opcionesParaDueno(plano, 8, new Set())
    expect(op.caso).toBe('juntas')
  })
})

describe('simularTurno y cabeGrupo', () => {
  it('sienta de mentira a los que esperan mesa', () => {
    const t = simularTurno(plano, [{ personas: 4, estadoReserva: 0 }, { personas: 4, estadoReserva: 0 }])
    expect(t.apartadas.size).toBe(2)
    expect(t.personas).toBe(8)
  })
  it('cierra la hora por aforo aunque queden mesas', () => {
    const aforo = aforoDe({ aforo: { max: 6 } })
    const r = cabeGrupo(plano, [{ personas: 4, mesaIds: ['A'], estadoReserva: 1 }], 4, aforo)
    expect(r).toMatchObject({ cabe: false, motivo: 'aforo' })
  })
  it('cierra la hora si no queda mesa aunque sobre aforo', () => {
    const aforo = aforoDe({ aforo: { max: 40 } })
    const reservas = [
      { personas: 2, mesaIds: ['A'], estadoReserva: 1 },
      { personas: 2, mesaIds: ['B'], estadoReserva: 1 },
      { personas: 2, mesaIds: ['C'], estadoReserva: 1 },
    ]
    expect(cabeGrupo(plano, reservas, 2, aforo)).toMatchObject({ cabe: false, motivo: 'mesas' })
  })
})

describe('estadoAforo', () => {
  it('avisa al pasar de lo cómodo', () => {
    const aforo = aforoDe({ aforo: { max: 40, seguro: 35 } })
    expect(estadoAforo(aforo, 30).nivel).toBe('ok')
    expect(estadoAforo(aforo, 36).nivel).toBe('cerca')
    expect(estadoAforo(aforo, 40).nivel).toBe('lleno')
  })
})

describe('asignarSolo', () => {
  const reservaMesa = { casos: { justa: 'auto', menos: 'dueno', mas: 'auto', bajo: 'dueno' } }
  it('da la mesa en los casos que el dueño dejó a Citaly', () => {
    expect(asignarSolo(plano, [], 4, { reservaMesa })).toEqual({ mesaIds: ['A'], caso: 'justa' })
  })
  it('deja al dueño los casos que se quedó él', () => {
    expect(asignarSolo(plano, [{ personas: 2, mesaIds: ['C'], estadoReserva: 1 }], 3, { reservaMesa })).toBe(null)
  })
  it('nunca junta mesas sola', () => {
    expect(asignarSolo(plano, [], 8, { reservaMesa })).toBe(null)
  })
  it('no da mesa sola si pasa de lo cómodo del aforo', () => {
    expect(asignarSolo(plano, [], 4, { reservaMesa: { ...reservaMesa, aforo: { max: 6, seguro: 3 } } })).toBe(null)
  })
})
