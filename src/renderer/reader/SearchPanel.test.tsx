import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { SearchPanel } from './SearchPanel'
import type { SearchState } from './useBookSearch'

const base: SearchState = { query: '', status: 'idle', results: [], progress: { done: 0, total: 0 }, truncated: false }
const result = (id: string, href: string, match = 'graal') => ({ id, cfi: `cfi-${id}`, href, before: 'o santo ', match, after: ' é um mito' })

const setup = (state: Partial<SearchState> = {}, extra: Partial<Parameters<typeof SearchPanel>[0]> = {}) => {
  const onSearch = vi.fn()
  const onSelect = vi.fn()
  render(
    <SearchPanel
      state={{ ...base, ...state }}
      onSearch={onSearch}
      onSelect={onSelect}
      chapterFor={(href) => (href === 'a.xhtml' ? 'Capítulo A' : 'Capítulo B')}
      {...extra}
    />
  )
  return { onSearch, onSelect }
}

describe('SearchPanel', () => {
  it('busca ao enviar o formulário (Enter)', () => {
    const { onSearch } = setup()
    fireEvent.change(screen.getByLabelText('Buscar no livro'), { target: { value: 'graal' } })
    fireEvent.submit(screen.getByRole('search'))
    expect(onSearch).toHaveBeenCalledWith('graal')
  })

  it('mostra o progresso enquanto busca', () => {
    setup({ status: 'searching', progress: { done: 3, total: 10 }, results: [result('1', 'a.xhtml')] })
    expect(screen.getByRole('status').textContent).toContain('3 de 10')
    expect(screen.getByRole('status').textContent).toContain('1 resultado')
  })

  it('lista resultados agrupados por capítulo, com o termo em destaque', () => {
    setup({
      status: 'done',
      query: 'graal',
      results: [result('1', 'a.xhtml'), result('2', 'a.xhtml'), result('3', 'b.xhtml')]
    })
    expect(screen.getAllByText('Capítulo A')).toHaveLength(1)
    expect(screen.getAllByText('Capítulo B')).toHaveLength(1)
    expect(screen.getAllByText('graal')[0].tagName).toBe('MARK')
    expect(screen.getByText('3 resultados')).toBeTruthy()
  })

  it('clicar num resultado chama onSelect com ele', () => {
    const { onSelect } = setup({ status: 'done', query: 'graal', results: [result('1', 'a.xhtml')] })
    fireEvent.click(screen.getByRole('button', { name: /santo/ }))
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: '1', cfi: 'cfi-1' }))
  })

  it('avisa quando não encontra nada', () => {
    setup({ status: 'done', query: 'xyz' })
    expect(screen.getByText('Nenhum resultado para “xyz”.')).toBeTruthy()
  })

  it('em livro só de imagens explica que não há texto para buscar', () => {
    setup({ status: 'done', query: 'xyz' }, { noText: true })
    expect(screen.getByText(/não há texto para buscar/)).toBeTruthy()
  })

  it('avisa quando a lista foi cortada no limite', () => {
    setup({ status: 'done', query: 'a', truncated: true, results: [result('1', 'a.xhtml')] })
    expect(screen.getByText(/Mais de 200 resultados/)).toBeTruthy()
  })
})
