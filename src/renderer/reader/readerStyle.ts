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

/** Espaço entre as duas páginas; metade dele vira a margem externa de cada página. */
export const PAGE_GAP = 96

const STYLE_ID = 'leitor-reader-style'

/**
 * CSS que sobrescreve o do livro. Muitos EPUBs (principalmente os exportados do InDesign) fixam
 * largura em pixels, pintam fundo branco em contêineres e fixam a cor do texto; sem isto o livro
 * vira uma "folha" estreita e branca no meio do tema escolhido.
 *
 * O `body` não pode ser tocado (largura, margem, padding): o epub.js o usa para montar as colunas.
 */
export function readerCss(textColor: string): string {
  return `
html, body { background: transparent !important; }
body * {
  background-color: transparent !important;
  color: ${textColor} !important;
  border-color: color-mix(in srgb, ${textColor} 25%, transparent) !important;
  box-shadow: none !important;
}
body { color: ${textColor} !important; }
body div, body section, body article, body main, body header, body footer, body aside, body figure, body nav {
  width: auto !important;
  min-width: 0 !important;
  max-width: 100% !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  float: none !important;
}
body img, body svg, body video, body canvas {
  max-width: 100% !important;
  max-height: 92vh !important;
  height: auto !important;
  object-fit: contain;
}
body p, body li, body blockquote { text-align: justify; hyphens: auto; -webkit-hyphens: auto; orphans: 2; widows: 2; }
body a { text-decoration-color: color-mix(in srgb, ${textColor} 45%, transparent); }
`
}

/** Cor atual por rendition: capítulos carregados depois de uma troca de tema usam a cor nova. */
const currentColor = new WeakMap<Rendition, string>()

function injectReaderCss(doc: Document | null | undefined, textColor: string): void {
  if (!doc?.head) return
  let el = doc.getElementById(STYLE_ID)
  if (!el) {
    el = doc.createElement('style')
    el.id = STYLE_ID
    doc.head.appendChild(el)
  }
  el.textContent = readerCss(textColor)
}

/**
 * Aplica tipografia, tamanho e cor. Precisa rodar ANTES da primeira exibição do livro: aplicar
 * depois reflui o texto e a posição salva deixa de apontar para o mesmo trecho.
 */
export function applyReaderStyle(rendition: Rendition, style: ReaderStyle): void {
  currentColor.set(rendition, style.textColor)
  rendition.themes.default(BASE_TYPOGRAPHY)
  rendition.themes.fontSize(`${style.fontSize}%`)
  rendition.hooks.content.register((contents: { document: Document }) =>
    injectReaderCss(contents.document, currentColor.get(rendition) ?? style.textColor)
  )
}

/** Troca a cor do texto nos capítulos já carregados (e nos próximos). */
export function updateReaderTextColor(rendition: Rendition, textColor: string): void {
  currentColor.set(rendition, textColor)
  for (const contents of rendition.getContents() as unknown as Array<{ document: Document }>) {
    injectReaderCss(contents.document, textColor)
  }
}
