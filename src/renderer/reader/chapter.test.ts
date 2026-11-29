import { describe, expect, it } from 'vitest'
import { chapterEndProgress, formatPagesLeft, pagesLeftInChapter, sectionStartProgress, tocStartIndexes } from './chapter'

const entry = (href: string, subitems: any[] = []) => ({ id: href, href, label: href, subitems })

describe('tocStartIndexes', () => {
  it('junta itens de todos os níveis, sem repetir e em ordem', () => {
    const idx: Record<string, number> = { a: 4, b: 1, c: 4, d: 9 }
    const toc = [entry('a', [entry('c')]), entry('b'), entry('d'), entry('fora')]
    expect(tocStartIndexes(toc, (h) => idx[h] ?? null)).toEqual([1, 4, 9])
  })
})

describe('sectionStartProgress', () => {
  const cfis = [
    'epubcfi(/6/2[a]!/4/2/1:0)',
    'epubcfi(/6/2[a]!/4/8/1:0)',
    'epubcfi(/6/4[b]!/4/2/1:0)',
    'epubcfi(/6/8[d]!/4/2/1:0)',
    'epubcfi(/6/8[d]!/4/6/1:0)'
  ]
  it('usa a primeira posição de cada seção; seção sem posições vira null', () => {
    expect(sectionStartProgress(cfis, ['/6/2[a]', '/6/4[b]', '/6/6[c]', '/6/8[d]'])).toEqual([0, 0.5, null, 0.75])
  })
  it('sem posições suficientes não há progresso', () => {
    expect(sectionStartProgress(['epubcfi(/6/2[a]!/4/2/1:0)'], ['/6/2[a]'])).toEqual([null])
  })
})

describe('chapterEndProgress', () => {
  const progress = [0, 0.2, null, 0.6, 0.9]
  it('é o início do próximo item do índice', () => {
    expect(chapterEndProgress([0, 3], progress, 1)).toBe(0.6)
    expect(chapterEndProgress([0, 2, 4], progress, 0)).toBe(0.6) // seção 2 sem posições: usa a seguinte
  })
  it('último capítulo vai até o fim do livro', () => {
    expect(chapterEndProgress([0, 3], progress, 3)).toBe(1)
    expect(chapterEndProgress([0, 3], progress, 4)).toBe(1)
  })
})

describe('pagesLeftInChapter', () => {
  const base = { sectionPage: 2, sectionTotal: 12, spineLength: 6, startProgress: null, totalPages: null }

  it('capítulo de uma seção só: conta exata pelas páginas reais, sem precisar de estimativa', () => {
    expect(pagesLeftInChapter({ ...base, endIndex: 2, starts: [0, 2, 3] })).toBe(10)
    expect(pagesLeftInChapter({ ...base, endIndex: 2, starts: [0, 2, 3], sectionPage: 12 })).toBe(0)
  })

  it('último capítulo do livro termina na última seção', () => {
    expect(pagesLeftInChapter({ ...base, endIndex: 5, starts: [0, 5] })).toBe(10)
  })

  it('capítulo que continua em outras seções soma a estimativa delas', () => {
    // seções 3 e 4 ocupam de 0.30 a 0.50 do livro; o próximo capítulo começa na 5 (0.50)
    const startProgress = [0, 0.1, 0.2, 0.3, 0.4, 0.5]
    expect(
      pagesLeftInChapter({ ...base, endIndex: 2, starts: [0, 2, 5], startProgress, totalPages: 100 })
    ).toBe(10 + 10 + 10)
  })

  it('sem estimativa pronta não chuta: devolve null', () => {
    expect(pagesLeftInChapter({ ...base, endIndex: 2, starts: [0, 2, 5] })).toBeNull()
  })

  it('seção seguinte sem texto (imagem, página curta) conta como uma página', () => {
    const startProgress = [0, 0.1, 0.2, null, null, 0.5]
    expect(pagesLeftInChapter({ ...base, endIndex: 2, starts: [0, 2, 5], startProgress, totalPages: 100 })).toBe(10 + 2)
  })

  it('seção seguinte com pouco texto nunca conta menos de uma página', () => {
    const startProgress = [0, 0.1, 0.2, 0.2001, 0.2002, 0.5]
    expect(pagesLeftInChapter({ ...base, endIndex: 2, starts: [0, 2, 4], startProgress, totalPages: 100 })).toBe(10 + 1)
  })

  it('em duas páginas por tela, uma seção curta ocupa uma tela inteira (2 páginas)', () => {
    const startProgress = [0, 0.1, 0.2, null, 0.2001, 0.2002]
    const input = { ...base, endIndex: 2, starts: [0, 2, 5], startProgress, totalPages: 100 }
    expect(pagesLeftInChapter({ ...input, pagesPerView: 2 })).toBe(10 + 2 + 2)
    expect(pagesLeftInChapter({ ...input, pagesPerView: 1 })).toBe(10 + 1 + 1)
  })

  it('livro de páginas-imagem: cada seção é uma página', () => {
    expect(pagesLeftInChapter({ ...base, endIndex: 1, starts: [0, 1, 5], pagePerSection: true })).toBe(3)
    expect(pagesLeftInChapter({ ...base, endIndex: 4, starts: [0, 1, 5], pagePerSection: true })).toBe(0)
  })
})

describe('formatPagesLeft', () => {
  it('concorda no singular e no plural', () => {
    expect(formatPagesLeft(0)).toBe('última página do capítulo')
    expect(formatPagesLeft(1)).toBe('falta 1 página no capítulo')
    expect(formatPagesLeft(5)).toBe('faltam 5 páginas no capítulo')
  })
})
