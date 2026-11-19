import type { Rendition } from 'epubjs'

export interface ReaderStyle {
  /** Tamanho da fonte em % (100 = padrão do livro). */
  fontSize: number
  /** Cor do texto do tema atual. */
  textColor: string
}

/** Tipografia padrão: o CSS do próprio livro continua valendo por cima. */
export const BASE_TYPOGRAPHY = {
  body: { 'line-height': '1.55', 'font-family': 'Georgia, "Iowan Old Style", "Times New Roman", serif' }
}

/**
 * Aplica tipografia, tamanho e cor. Precisa rodar ANTES da primeira exibição do livro: aplicar
 * depois reflui o texto e a posição salva deixa de apontar para o mesmo trecho.
 */
export function applyReaderStyle(rendition: Rendition, style: ReaderStyle): void {
  rendition.themes.default(BASE_TYPOGRAPHY)
  rendition.themes.override('color', style.textColor, true)
  rendition.themes.override('background', 'transparent', true)
  rendition.themes.fontSize(`${style.fontSize}%`)
}
