import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PageFooter } from './PageFooter'

describe('PageFooter', () => {
  it('mostra páginas, total e porcentagem quando a contagem está pronta', () => {
    render(<PageFooter info={{ firstPage: 42, lastPage: 43, totalPages: 310, percent: 13 }} percent={13} />)
    expect(screen.getByText('Páginas 42–43 de 310 · 13%')).toBeTruthy()
  })

  it('mostra só a porcentagem enquanto o total de páginas ainda é calculado', () => {
    render(<PageFooter info={null} percent={7} />)
    expect(screen.getByText('7%')).toBeTruthy()
  })

  it('acrescenta quantas páginas faltam para o fim do capítulo', () => {
    const info = { firstPage: 42, lastPage: 43, totalPages: 310, percent: 13 }
    render(<PageFooter info={info} percent={13} pagesLeft={5} />)
    expect(screen.getByText('Páginas 42–43 de 310 · 13% · faltam 5 páginas no capítulo')).toBeTruthy()
  })

  it('no fim do capítulo diz que é a última página', () => {
    const info = { firstPage: 42, lastPage: 43, totalPages: 310, percent: 13 }
    render(<PageFooter info={info} percent={13} pagesLeft={0} />)
    expect(screen.getByText(/última página do capítulo/)).toBeTruthy()
  })

  it('mostra o que falta no capítulo mesmo antes de o total de páginas estar pronto', () => {
    render(<PageFooter info={null} percent={7} pagesLeft={3} />)
    expect(screen.getByText('7% · faltam 3 páginas no capítulo')).toBeTruthy()
  })
})
