import { describe, it, expect } from 'vitest'
import { themes, clampFontSize, themeVars } from './themes'
import { contrastRatio } from '../testing/contrast'
import type { Theme } from '../../shared/types'

const ids: Theme[] = ['white', 'sepia', 'black']

describe('clampFontSize', () => {
  it('limita em 70 e 200', () => {
    expect(clampFontSize(10)).toBe(70)
    expect(clampFontSize(500)).toBe(200)
  })

  it('arredonda para múltiplo de 10', () => {
    expect(clampFontSize(123)).toBe(120)
    expect(clampFontSize(127)).toBe(130)
  })

  it('volta para 100 quando o valor não é número', () => {
    expect(clampFontSize(NaN)).toBe(100)
  })
})

describe('themes', () => {
  it('existem exatamente os três temas da spec, com os fundos definidos', () => {
    expect(Object.keys(themes).sort()).toEqual([...ids].sort())
    expect(themes.white.bg).toBe('#ffffff')
    expect(themes.sepia.bg).toBe('#f4ecd8')
    expect(themes.black.bg).toBe('#000000')
  })

  it('os três temas têm contraste mínimo 4.5:1 entre bg e text', () => {
    for (const id of ids) expect(contrastRatio(themes[id].bg, themes[id].text)).toBeGreaterThanOrEqual(4.5)
  })

  it('o texto sobre o destaque de cada tema tem contraste mínimo 4.5:1 e o destaque difere do fundo', () => {
    for (const id of ids) {
      const t = themes[id]
      expect(contrastRatio(t.highlight, t.highlightText)).toBeGreaterThanOrEqual(4.5)
      expect(t.highlight).not.toBe(t.bg)
    }
  })

  it('o destaque multiplica nos temas claros e clareia no preto (modo de mistura via CSS)', () => {
    expect(themeVars('white')['--highlight-blend']).toBe('multiply')
    expect(themeVars('sepia')['--highlight-blend']).toBe('multiply')
    expect(themeVars('black')['--highlight-blend']).toBe('screen')
  })

  it('themeVars expõe as cores do tema como variáveis CSS', () => {
    const v = themeVars('sepia')
    expect(v['--bg']).toBe(themes.sepia.bg)
    expect(v['--text']).toBe(themes.sepia.text)
    expect(v['--highlight']).toBe(themes.sepia.highlight)
  })
})
