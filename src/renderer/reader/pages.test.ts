import { describe, it, expect } from 'vitest'
import { CharsPerPageEstimator, computePageInfo, fallbackProgress, formatFooter } from './pages'

describe('fallbackProgress', () => {
  it('começa em 0 no início do primeiro capítulo', () => {
    expect(fallbackProgress({ index: 0, page: 1, pages: 4, spineLength: 12 })).toBe(0)
  })

  it('o início do capítulo 7 de 12 vale metade', () => {
    expect(fallbackProgress({ index: 6, page: 1, pages: 4, spineLength: 12 })).toBeCloseTo(0.5)
  })

  it('avança dentro do capítulo conforme a página', () => {
    expect(fallbackProgress({ index: 11, page: 4, pages: 4, spineLength: 12 })).toBeCloseTo((11 + 3 / 4) / 12)
  })

  it('livro sem capítulos ou capítulo sem páginas não gera NaN', () => {
    expect(fallbackProgress({ index: 0, page: 1, pages: 0, spineLength: 0 })).toBe(0)
  })
})

const base = { progress: 0, charsTotal: 310_000, charsPerPage: 1000, spreadSize: 2 as const }

describe('computePageInfo', () => {
  it('percent arredonda progress para inteiro', () => {
    expect(computePageInfo({ ...base, progress: 0.426 }).percent).toBe(43)
    expect(computePageInfo({ ...base, progress: 0.424 }).percent).toBe(42)
  })

  it('totalPages sobe ao aumentar a fonte (charsPerPage menor)', () => {
    const normal = computePageInfo({ ...base, charsTotal: 100_000, charsPerPage: 2000 })
    const bigFont = computePageInfo({ ...base, charsTotal: 100_000, charsPerPage: 1000 })
    expect(normal.totalPages).toBe(50)
    expect(bigFont.totalPages).toBe(100)
  })

  it('a porcentagem não muda com o tamanho da página, só o total de páginas', () => {
    const a = computePageInfo({ ...base, progress: 0.5, charsPerPage: 2000 })
    const b = computePageInfo({ ...base, progress: 0.5, charsPerPage: 1000 })
    expect(a.percent).toBe(b.percent)
    expect(b.totalPages).toBeGreaterThan(a.totalPages)
  })

  it('lastPage nunca passa de totalPages', () => {
    const info = computePageInfo({ ...base, progress: 0.9999 })
    expect(info.lastPage).toBeLessThanOrEqual(info.totalPages)
  })

  it('no começo do livro a página é 1 e a porcentagem 0', () => {
    const info = computePageInfo({ ...base, progress: 0 })
    expect(info.firstPage).toBe(1)
    expect(info.percent).toBe(0)
  })

  it('no fim do livro a página é a última e a porcentagem 100', () => {
    const info = computePageInfo({ ...base, progress: 1 })
    expect(info.firstPage).toBe(info.totalPages)
    expect(info.lastPage).toBe(info.totalPages)
    expect(info.percent).toBe(100)
  })

  it('livro vazio ou página inválida não quebra: 1 página', () => {
    expect(computePageInfo({ ...base, charsTotal: 0 }).totalPages).toBe(1)
    expect(computePageInfo({ ...base, charsPerPage: 0 }).totalPages).toBe(1)
  })
})

describe('formatFooter', () => {
  it('com duas páginas usa "Páginas 42–43 de 310 · 13%"', () => {
    expect(formatFooter({ firstPage: 42, lastPage: 43, totalPages: 310, percent: 13 })).toBe(
      'Páginas 42–43 de 310 · 13%'
    )
  })

  it('com uma página usa "Página 42 de 310 · 13%"', () => {
    expect(formatFooter({ firstPage: 42, lastPage: 42, totalPages: 310, percent: 13 })).toBe(
      'Página 42 de 310 · 13%'
    )
  })
})

describe('CharsPerPageEstimator', () => {
  it('estima pela média ponderada das seções observadas', () => {
    const e = new CharsPerPageEstimator()
    e.add(0, 10_000, 5) // 2000 por página
    e.add(1, 3_000, 3) // 1000 por página
    expect(e.value()).toBeCloseTo(13_000 / 8)
  })

  it('observar a mesma seção de novo substitui a amostra anterior', () => {
    const e = new CharsPerPageEstimator()
    e.add(0, 10_000, 5)
    e.add(0, 10_000, 10)
    expect(e.value()).toBe(1000)
  })

  it('ignora amostras sem páginas ou sem texto e começa sem valor', () => {
    const e = new CharsPerPageEstimator()
    expect(e.value()).toBeNull()
    e.add(0, 5000, 0)
    e.add(1, 0, 4)
    expect(e.value()).toBeNull()
  })

  it('reset esquece as amostras', () => {
    const e = new CharsPerPageEstimator()
    e.add(0, 10_000, 5)
    e.reset()
    expect(e.value()).toBeNull()
  })
})
