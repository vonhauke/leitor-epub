import { describe, it, expect } from 'vitest'
import { findBookmarkAt, sortBookmarks } from './bookmarks'
import type { Bookmark } from '../../shared/types'

const bm = (id: string, cfi: string, progress = 0): Bookmark => ({
  id,
  bookId: 'b',
  cfi,
  chapter: 'Cap',
  progress,
  createdAt: 1
})

// na prática o compare é o do EpubCFI; aqui as "CFIs" são números como texto
const compare = (a: string, b: string) => Number(a) - Number(b)

describe('findBookmarkAt', () => {
  it('acha o marcador dentro da tela atual', () => {
    const marks = [bm('a', '5'), bm('b', '50')]
    expect(findBookmarkAt(marks, '10', '60', compare)?.id).toBe('b')
  })

  it('não acha marcador fora da tela', () => {
    expect(findBookmarkAt([bm('a', '5'), bm('b', '90')], '10', '60', compare)).toBeUndefined()
  })

  it('os limites da tela contam (início e fim)', () => {
    expect(findBookmarkAt([bm('a', '10')], '10', '60', compare)?.id).toBe('a')
    expect(findBookmarkAt([bm('a', '60')], '10', '60', compare)?.id).toBe('a')
  })

  it('devolve undefined sem marcadores', () => {
    expect(findBookmarkAt([], '10', '60', compare)).toBeUndefined()
  })
})

describe('sortBookmarks', () => {
  it('ordena pela posição no livro', () => {
    const sorted = sortBookmarks([bm('c', '3', 0.9), bm('a', '1', 0.1), bm('b', '2', 0.5)])
    expect(sorted.map((m) => m.id)).toEqual(['a', 'b', 'c'])
  })
})
