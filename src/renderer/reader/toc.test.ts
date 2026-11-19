import { describe, it, expect } from 'vitest'
import { chapterForHref, type TocEntry } from './toc'

const toc: TocEntry[] = [
  {
    id: 'a',
    href: 'text/c1.xhtml',
    label: 'Capítulo 1',
    subitems: [{ id: 'a1', href: 'text/c1.xhtml#s2', label: 'Seção 1.2' }]
  },
  { id: 'b', href: 'text/c2.xhtml', label: 'Capítulo 2' }
]

describe('chapterForHref', () => {
  it('acha o capítulo ignorando o #fragmento do índice', () => {
    expect(chapterForHref(toc, 'text/c2.xhtml')).toBe('Capítulo 2')
  })

  it('usa o item de nível mais alto quando a seção tem vários itens', () => {
    expect(chapterForHref(toc, 'text/c1.xhtml')).toBe('Capítulo 1')
  })

  it('aceita caminho com prefixo diferente (OEBPS/…)', () => {
    expect(chapterForHref(toc, 'OEBPS/text/c2.xhtml')).toBe('Capítulo 2')
  })

  it('devolve string vazia quando a seção não está no índice', () => {
    expect(chapterForHref(toc, 'text/outro.xhtml')).toBe('')
    expect(chapterForHref([], 'text/c1.xhtml')).toBe('')
  })
})
