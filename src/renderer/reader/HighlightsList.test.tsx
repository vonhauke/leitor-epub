import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HighlightsList } from './HighlightsList'
import { SelectionToolbar } from './SelectionToolbar'

const items = [
  { id: 'h1', cfiRange: 'epubcfi(/6/4)', text: 'Ninguém sabia quem a tinha construído.', chapter: 'Capítulo 2' },
  { id: 'h2', cfiRange: 'epubcfi(/6/8)', text: 'Cada livro tinha o seu próprio silêncio.', chapter: '' }
]

describe('HighlightsList', () => {
  it('mostra o trecho e o capítulo de cada destaque', () => {
    render(<HighlightsList items={items} onSelect={() => {}} onRemove={() => {}} />)
    expect(screen.getByText('Ninguém sabia quem a tinha construído.')).toBeTruthy()
    expect(screen.getByText('Capítulo 2')).toBeTruthy()
    expect(screen.getByText('Cada livro tinha o seu próprio silêncio.')).toBeTruthy()
  })

  it('clicar no trecho chama onSelect com a posição', () => {
    const onSelect = vi.fn()
    render(<HighlightsList items={items} onSelect={onSelect} onRemove={() => {}} />)
    fireEvent.click(screen.getByText('Cada livro tinha o seu próprio silêncio.'))
    expect(onSelect).toHaveBeenCalledWith('epubcfi(/6/8)')
  })

  it('o botão remover chama onRemove com o id e não navega', () => {
    const onSelect = vi.fn()
    const onRemove = vi.fn()
    render(<HighlightsList items={items} onSelect={onSelect} onRemove={onRemove} />)
    fireEvent.click(screen.getAllByLabelText('Remover destaque')[0])
    expect(onRemove).toHaveBeenCalledWith('h1')
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('sem destaques mostra "Nenhum destaque ainda."', () => {
    render(<HighlightsList items={[]} onSelect={() => {}} onRemove={() => {}} />)
    expect(screen.getByText('Nenhum destaque ainda.')).toBeTruthy()
  })
})

describe('SelectionToolbar', () => {
  it('no modo criar mostra "Destacar" na posição dada e chama onAction', () => {
    const onAction = vi.fn()
    render(<SelectionToolbar mode="create" x={120} y={80} onAction={onAction} />)
    const btn = screen.getByText('Destacar')
    expect((btn.parentElement as HTMLElement).style.left).toBe('120px')
    expect((btn.parentElement as HTMLElement).style.top).toBe('80px')
    fireEvent.click(btn)
    expect(onAction).toHaveBeenCalledTimes(1)
  })

  it('no modo remover mostra "Remover"', () => {
    render(<SelectionToolbar mode="remove" x={0} y={0} onAction={() => {}} />)
    expect(screen.getByText('Remover')).toBeTruthy()
  })
})
