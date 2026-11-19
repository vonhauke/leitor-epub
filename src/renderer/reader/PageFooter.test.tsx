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
})
