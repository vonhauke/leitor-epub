import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { TocList } from './TocList'
import { toTocEntries, type TocEntry } from './toc'

const items: TocEntry[] = [
  { id: 'a', href: 'c1.xhtml', label: 'Capítulo 1', subitems: [{ id: 'a1', href: 'c1.xhtml#s1', label: 'Seção 1.1' }] },
  { id: 'b', href: 'c2.xhtml', label: 'Capítulo 2' }
]

describe('TocList', () => {
  it('lista os capítulos e chama onSelect com o href', () => {
    const onSelect = vi.fn()
    render(<TocList items={items} onSelect={onSelect} />)
    fireEvent.click(screen.getByText('Capítulo 2'))
    expect(onSelect).toHaveBeenCalledWith('c2.xhtml')
  })

  it('mostra "Sem índice" quando items está vazio', () => {
    render(<TocList items={[]} onSelect={() => {}} />)
    expect(screen.getByText('Sem índice')).toBeTruthy()
  })

  it('capítulos aninhados aparecem indentados e também são clicáveis', () => {
    const onSelect = vi.fn()
    render(<TocList items={items} onSelect={onSelect} />)
    expect(screen.getByText('Capítulo 1').closest('button')?.getAttribute('data-depth')).toBe('0')
    const nested = screen.getByText('Seção 1.1').closest('button')!
    expect(nested.getAttribute('data-depth')).toBe('1')
    fireEvent.click(nested)
    expect(onSelect).toHaveBeenCalledWith('c1.xhtml#s1')
  })
})

describe('toTocEntries', () => {
  it('apara espaços do rótulo e converte os subitens', () => {
    const out = toTocEntries([
      { id: 'x', href: 'c1.xhtml', label: '  Capítulo 1\n', subitems: [{ id: 'y', href: 'c1.xhtml#a', label: ' Seção ' }] }
    ] as any)
    expect(out).toEqual([
      { id: 'x', href: 'c1.xhtml', label: 'Capítulo 1', subitems: [{ id: 'y', href: 'c1.xhtml#a', label: 'Seção', subitems: [] }] }
    ])
  })

  it('descarta itens sem href ou sem rótulo', () => {
    const out = toTocEntries([
      { id: '1', href: '', label: 'Sem link' },
      { id: '2', href: 'c.xhtml', label: '   ' },
      { id: '3', href: 'ok.xhtml', label: 'Ok' }
    ] as any)
    expect(out.map((e) => e.id)).toEqual(['3'])
  })
})
