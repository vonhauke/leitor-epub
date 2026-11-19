import type { Rendition } from 'epubjs'
import type { Highlight, Theme } from '../../shared/types'
import { themes } from '../theme/themes'

const MAX_TEXT = 300

/** Texto do trecho como será guardado: espaços colapsados, até 300 caracteres. */
export function normalizeSelectionText(raw: string): string {
  const text = raw.replace(/\s+/g, ' ').trim()
  return text.length > MAX_TEXT ? text.slice(0, MAX_TEXT - 1) + '…' : text
}

/**
 * Atributos SVG do destaque (desenhado por cima do texto) para cada tema. O epub.js grava estes
 * valores como atributos, e `mix-blend-mode` não é atributo SVG: o modo de mistura vem do CSS
 * (`.app-highlight` em reader.css, usando a variável `--highlight-blend` do tema).
 */
export function highlightStyle(theme: Theme): Record<string, string> {
  if (theme === 'black') return { fill: '#e0a800', 'fill-opacity': '0.3' }
  return { fill: themes[theme].highlight, 'fill-opacity': '0.55' }
}

/**
 * (Re)aplica todos os destaques no livro com o estilo dado. Um destaque com CFI inválida
 * é ignorado e não impede os demais.
 */
export function applyHighlights(
  rendition: Rendition,
  items: Highlight[],
  style: Record<string, string>,
  onClick: (h: Highlight, e: MouseEvent) => void
): void {
  for (const h of items) {
    try {
      rendition.annotations.remove(h.cfiRange, 'highlight')
      rendition.annotations.highlight(h.cfiRange, { id: h.id }, (e: MouseEvent) => onClick(h, e), 'app-highlight', style)
    } catch {
      // CFI que não existe mais neste livro: o destaque continua na lista, só não é pintado
    }
  }
}

export function sortHighlights(items: Highlight[], compare: (a: string, b: string) => number): Highlight[] {
  return [...items].sort((a, b) => compare(a.cfiRange, b.cfiRange))
}
