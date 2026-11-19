import { describe, it, expect, vi } from 'vitest'
import { applyHighlights, highlightStyle, normalizeSelectionText, sortHighlights } from './highlights'
import type { Highlight } from '../../shared/types'

const hl = (id: string, cfiRange: string): Highlight => ({ id, bookId: 'b', cfiRange, text: 't', createdAt: 1 })

describe('normalizeSelectionText', () => {
  it('colapsa espaços e quebras de linha', () => {
    expect(normalizeSelectionText('  Era  uma\n\nvez,\t num lugar  ')).toBe('Era uma vez, num lugar')
  })

  it('limita a 300 caracteres e termina com "…"', () => {
    const out = normalizeSelectionText('a'.repeat(500))
    expect(out.length).toBe(300)
    expect(out.endsWith('…')).toBe(true)
  })

  it('texto de até 300 caracteres fica inteiro', () => {
    expect(normalizeSelectionText('b'.repeat(300))).toBe('b'.repeat(300))
  })

  it('texto vazio devolve string vazia', () => {
    expect(normalizeSelectionText('   \n ')).toBe('')
  })
})

describe('highlightStyle', () => {
  it('só usa propriedades que valem como atributo SVG (o modo de mistura vem do CSS do tema)', () => {
    for (const theme of ['white', 'sepia', 'black'] as const) {
      expect(Object.keys(highlightStyle(theme)).sort()).toEqual(['fill', 'fill-opacity'])
    }
  })

  it('cada tema tem sua própria cor', () => {
    const fills = new Set((['white', 'sepia', 'black'] as const).map((t) => highlightStyle(t).fill))
    expect(fills.size).toBe(3)
  })
})

describe('applyHighlights', () => {
  function fakeRendition() {
    const calls: string[] = []
    return {
      calls,
      rendition: {
        annotations: {
          remove: vi.fn((cfi: string) => calls.push(`remove ${cfi}`)),
          highlight: vi.fn((cfi: string) => calls.push(`highlight ${cfi}`))
        }
      } as any
    }
  }

  it('remove e re-adiciona cada destaque com o estilo dado', () => {
    const { rendition, calls } = fakeRendition()
    applyHighlights(rendition, [hl('1', 'a'), hl('2', 'b')], { fill: 'red' }, () => {})
    expect(calls).toEqual(['remove a', 'highlight a', 'remove b', 'highlight b'])
    expect(rendition.annotations.highlight.mock.calls[0][4]).toEqual({ fill: 'red' })
  })

  it('uma CFI inválida não impede os outros destaques', () => {
    const { rendition, calls } = fakeRendition()
    rendition.annotations.highlight.mockImplementationOnce(() => {
      throw new Error('cfi inválida')
    })
    applyHighlights(rendition, [hl('1', 'ruim'), hl('2', 'bom')], { fill: 'red' }, () => {})
    expect(calls).toContain('highlight bom')
  })

  it('clicar num destaque chama o callback com o destaque', () => {
    const { rendition } = fakeRendition()
    const onClick = vi.fn()
    const item = hl('1', 'a')
    applyHighlights(rendition, [item], { fill: 'red' }, onClick)
    const cb = rendition.annotations.highlight.mock.calls[0][2]
    const ev = { clientX: 10, clientY: 20 }
    cb(ev)
    expect(onClick).toHaveBeenCalledWith(item, ev)
  })
})

describe('sortHighlights', () => {
  it('ordena pela posição no livro', () => {
    const compare = (a: string, b: string) => Number(a) - Number(b)
    const sorted = sortHighlights([hl('c', '30'), hl('a', '10'), hl('b', '20')], compare)
    expect(sorted.map((h) => h.id)).toEqual(['a', 'b', 'c'])
  })
})
