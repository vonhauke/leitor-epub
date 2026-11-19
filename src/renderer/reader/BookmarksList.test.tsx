import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { BookmarksList } from './BookmarksList'
import type { Bookmark } from '../../shared/types'

const marks: Bookmark[] = [
  { id: 'm1', bookId: 'b', cfi: 'epubcfi(/6/4)', chapter: 'Capítulo 2', progress: 0.25, createdAt: 1 },
  { id: 'm2', bookId: 'b', cfi: 'epubcfi(/6/8)', chapter: '', progress: 0.5, createdAt: 2 }
]

describe('BookmarksList', () => {
  it('mostra o capítulo e a porcentagem de cada marcador', () => {
    render(<BookmarksList items={marks} onSelect={() => {}} onRemove={() => {}} />)
    expect(screen.getByText('Capítulo 2')).toBeTruthy()
    expect(screen.getByText('25%')).toBeTruthy()
    expect(screen.getByText('50%')).toBeTruthy()
  })

  it('marcador sem capítulo aparece como "Página marcada"', () => {
    render(<BookmarksList items={marks} onSelect={() => {}} onRemove={() => {}} />)
    expect(screen.getByText('Página marcada')).toBeTruthy()
  })

  it('clicar no marcador chama onSelect com a posição', () => {
    const onSelect = vi.fn()
    render(<BookmarksList items={marks} onSelect={onSelect} onRemove={() => {}} />)
    fireEvent.click(screen.getByText('Capítulo 2'))
    expect(onSelect).toHaveBeenCalledWith('epubcfi(/6/4)')
  })

  it('o botão remover chama onRemove com o id e não navega', () => {
    const onSelect = vi.fn()
    const onRemove = vi.fn()
    render(<BookmarksList items={marks} onSelect={onSelect} onRemove={onRemove} />)
    fireEvent.click(screen.getByLabelText('Remover marcador de Capítulo 2'))
    expect(onRemove).toHaveBeenCalledWith('m1')
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('sem marcadores mostra "Nenhum marcador ainda."', () => {
    render(<BookmarksList items={[]} onSelect={() => {}} onRemove={() => {}} />)
    expect(screen.getByText('Nenhum marcador ainda.')).toBeTruthy()
  })
})
