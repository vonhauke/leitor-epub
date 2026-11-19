import { describe, expect, it } from 'vitest'
import { detectFixedLayout } from './fixedLayout'

describe('detectFixedLayout', () => {
  it('reconhece <meta name="fixed-layout"> e a resolução original', () => {
    const opf = `<metadata><meta name="fixed-layout" content="true"/><meta name="original-resolution" content="1800x2700"/></metadata>`
    expect(detectFixedLayout(opf)).toEqual({ fixed: true, pageRatio: 1800 / 2700 })
  })

  it('reconhece rendition:layout pre-paginated', () => {
    const opf = `<metadata><meta property="rendition:layout">pre-paginated</meta></metadata>`
    expect(detectFixedLayout(opf)).toEqual({ fixed: true, pageRatio: 2 / 3 })
  })

  it('aceita atributos em outra ordem', () => {
    const opf = `<meta content="true" name="fixed-layout"/><meta content="1000 x 1500" name="original-resolution"/>`
    expect(detectFixedLayout(opf)).toEqual({ fixed: true, pageRatio: 1000 / 1500 })
  })

  it('livro de texto corrido não é layout fixo', () => {
    expect(detectFixedLayout(`<metadata><meta property="rendition:layout">reflowable</meta></metadata>`).fixed).toBe(false)
    expect(detectFixedLayout('<package/>').fixed).toBe(false)
  })
})
