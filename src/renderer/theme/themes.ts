import type { Theme } from '../../shared/types'

export interface ThemeColors {
  bg: string
  text: string
  ui: string
  highlight: string
  highlightText: string
  /** Como o destaque (desenhado por cima do texto) se mistura com o que está embaixo. */
  highlightBlend: 'multiply' | 'screen'
}

export const themes: Record<Theme, ThemeColors> = {
  white: { bg: '#ffffff', text: '#1d1d1f', ui: '#6e6e73', highlight: '#ffe98a', highlightText: '#1d1d1f', highlightBlend: 'multiply' },
  sepia: { bg: '#f4ecd8', text: '#4a3b28', ui: '#8a7a62', highlight: '#f2d56b', highlightText: '#3a2d1c', highlightBlend: 'multiply' },
  black: { bg: '#000000', text: '#bdbdc2', ui: '#8e8e93', highlight: '#6b5a14', highlightText: '#ffffff', highlightBlend: 'screen' }
}

export const themeLabels: Record<Theme, string> = { white: 'Branco', sepia: 'Sépia', black: 'Preto' }

export const MIN_FONT = 70
export const MAX_FONT = 200
export const FONT_STEP = 10

export function clampFontSize(n: number): number {
  if (!Number.isFinite(n)) return 100
  const stepped = Math.round(n / FONT_STEP) * FONT_STEP
  return Math.min(MAX_FONT, Math.max(MIN_FONT, stepped))
}

export function themeVars(theme: Theme): Record<string, string> {
  const t = themes[theme]
  return {
    '--bg': t.bg,
    '--text': t.text,
    '--ui': t.ui,
    '--highlight': t.highlight,
    '--highlight-text': t.highlightText,
    '--highlight-blend': t.highlightBlend
  }
}
