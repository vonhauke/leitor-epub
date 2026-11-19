import { describe, expect, it } from 'vitest'
import { readerCss } from './readerStyle'

describe('readerCss', () => {
  const css = readerCss('#4a3b28')

  it('aplica a cor do tema ao texto, com !important para vencer o CSS do livro', () => {
    expect(css).toContain('color: #4a3b28 !important')
  })

  it('deixa fundos transparentes para o tema aparecer por trás do texto', () => {
    expect(css).toContain('background: transparent !important')
    expect(css).toContain('background-color: transparent !important')
  })

  it('não mexe em largura/margem/padding do body (o epub.js os usa para as colunas)', () => {
    expect(css).not.toMatch(/(^|\n)body\s*\{[^}]*(width|margin|padding)/)
  })
})
