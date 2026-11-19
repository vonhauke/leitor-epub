import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { SidePanel } from './SidePanel'

const tabs = [
  { id: 'toc', label: 'Índice', content: <p>conteúdo do índice</p> },
  { id: 'highlights', label: 'Destaques', content: <p>conteúdo dos destaques</p> },
  { id: 'bookmarks', label: 'Marcadores', content: <p>conteúdo dos marcadores</p> }
]

describe('SidePanel', () => {
  it('mostra o conteúdo da aba ativa', () => {
    render(<SidePanel tabs={tabs} active="highlights" onActive={() => {}} onClose={() => {}} />)
    expect(screen.getByText('conteúdo dos destaques')).toBeTruthy()
    expect(screen.queryByText('conteúdo do índice')).toBeNull()
  })

  it('clicar numa aba chama onActive com o id', () => {
    const onActive = vi.fn()
    render(<SidePanel tabs={tabs} active="toc" onActive={onActive} onClose={() => {}} />)
    fireEvent.click(screen.getByText('Marcadores'))
    expect(onActive).toHaveBeenCalledWith('bookmarks')
  })

  it('Esc fecha o painel', () => {
    const onClose = vi.fn()
    render(<SidePanel tabs={tabs} active="toc" onActive={() => {}} onClose={onClose} />)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('clicar fora do painel fecha, clicar dentro não', () => {
    const onClose = vi.fn()
    render(<SidePanel tabs={tabs} active="toc" onActive={() => {}} onClose={onClose} />)
    fireEvent.click(screen.getByText('conteúdo do índice'))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.click(screen.getByTestId('panel-backdrop'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
