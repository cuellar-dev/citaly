import { describe, expect, it } from 'vitest'
import { contraste, normalizarCatalogo, rutaQuieroAsi, textoSobre, urlFotoSegura, varsAmbiente } from './catalogo.js'
import { TRABAJOS_DEMO } from '../data/trabajosDemo.js'

/* El esquema es lo que hace seguro dar libertad de diseño (docs/catalogo.md §4):
   lo que no está en las listas se descarta. */

const FOTO = { id: 'f1', url: 'https://images.unsplash.com/photo-1?w=800' }
const base = (extra = {}) => ({ fotos: [FOTO], bloques: [{ id: 'b1', tipo: 'galeria', fotos: ['f1'] }], ...extra })

describe('normalizarCatalogo', () => {
  it('devuelve null si no hay nada que enseñar', () => {
    expect(normalizarCatalogo(null)).toBeNull()
    expect(normalizarCatalogo({ fotos: [FOTO], bloques: [] })).toBeNull()
  })

  it('cambia valores fuera de lista por los de por defecto', () => {
    const c = normalizarCatalogo(
      base({
        ambiente: { base: 'hacker', tipografia: 'Comic Sans', esquinas: '50%', fondo: { tipo: 'css', css: 'url(evil)' } },
        bloques: [{ id: 'b1', tipo: 'galeria', disposicion: 'flotante', marco: 'iframe', fotos: ['f1'] }],
      }),
    )
    expect(c.ambiente.base).toBe('claro')
    expect(c.ambiente.tipografia).toBe('moderna')
    expect(c.ambiente.esquinas).toBe('suaves')
    expect(c.ambiente.fondo).toEqual({ tipo: 'liso', color: '#f7f4ee' })
    expect(c.bloques[0].disposicion).toBe('cuadricula2')
    expect(c.bloques[0].marco).toBe('sin')
  })

  it('solo acepta colores hex de 6 cifras', () => {
    expect(normalizarCatalogo(base({ ambiente: { acento: 'red; background:url(x)' } })).ambiente.acento).toBe('#0f766e')
    expect(normalizarCatalogo(base({ ambiente: { acento: '#ABCDEF' } })).ambiente.acento).toBe('#abcdef')
  })

  it('quita etiquetas HTML y recorta los textos', () => {
    const c = normalizarCatalogo(base({ bloques: [{ id: 'b1', tipo: 'estilo', titulo: '<img src=x onerror=alert(1)>Hola', texto: 'x'.repeat(900), fotos: ['f1'] }] }))
    expect(c.bloques[0].titulo).toBe('Hola')
    expect(c.bloques[0].texto).toHaveLength(600)
  })

  it('descarta fotos de hosts no permitidos o sin https', () => {
    const c = normalizarCatalogo({
      fotos: [FOTO, { id: 'f2', url: 'http://images.unsplash.com/x' }, { id: 'f3', url: 'https://malo.com/x.jpg' }, { id: 'f4', url: 'javascript:alert(1)' }],
      bloques: [{ id: 'b1', tipo: 'galeria', fotos: ['f1', 'f2', 'f3', 'f4'] }],
    })
    expect(c.bloques[0].fotos.map((f) => f.id)).toEqual(['f1'])
    expect(urlFotoSegura('https://res.cloudinary.com/citaly/image/upload/a.jpg')).toBeTruthy()
  })

  it('ignora tipos de bloque desconocidos y bloques sin fotos', () => {
    const c = normalizarCatalogo(base({ bloques: [{ id: 'x', tipo: 'script', fotos: ['f1'] }, { id: 'y', tipo: 'galeria', fotos: ['nada'] }, { id: 'b1', tipo: 'galeria', fotos: ['f1'] }] }))
    expect(c.bloques.map((b) => b.id)).toEqual(['b1'])
  })

  it('todos los catálogos de prueba salen completos', () => {
    for (const [id, crudo] of Object.entries(TRABAJOS_DEMO)) {
      const c = normalizarCatalogo(crudo)
      expect(c, id).not.toBeNull()
      expect(c.bloques.length, id).toBe(crudo.bloques.length)
      expect(c.portada, id).not.toBeNull()
    }
  })
})

describe('colores del ambiente', () => {
  it('el texto siempre se lee sobre el fondo', () => {
    for (const crudo of Object.values(TRABAJOS_DEMO)) {
      const vars = varsAmbiente(normalizarCatalogo(crudo).ambiente)
      expect(contraste(vars['--cat-texto'], vars['--cat-fondo-color'])).toBeGreaterThanOrEqual(4.5)
      expect(contraste(vars['--cat-sobre-acento'], vars['--cat-acento'])).toBeGreaterThanOrEqual(3)
    }
  })

  it('elige texto claro sobre oscuro y oscuro sobre claro', () => {
    expect(textoSobre('#000000')).toBe('#f7f5f2')
    expect(textoSobre('#ffffff')).toBe('#17191a')
  })
})

describe('rutaQuieroAsi', () => {
  it('lleva la foto y su servicio a la reserva', () => {
    expect(rutaQuieroAsi('diva-nails', { id: 'dn-lila', servicioId: 'manicura-basica' })).toBe(
      '/local/diva-nails/reservar-cita?ref=dn-lila&servicio=manicura-basica',
    )
    expect(rutaQuieroAsi('x', { id: 'a b' })).toBe('/local/x/reservar-cita?ref=a+b')
  })
})
