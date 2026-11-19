export interface FixedLayoutInfo {
  /** Livro cujas páginas têm tamanho fixo (quadrinhos, revistas, livros escaneados). */
  fixed: boolean
  /** Largura ÷ altura de uma página (usado para dimensionar as duas páginas na tela). */
  pageRatio: number
}

const DEFAULT_RATIO = 2 / 3

/**
 * Detecta livros de layout fixo a partir do OPF. O epub.js só reconhece `rendition:layout`; muitos
 * livros (como os feitos no Sigil) declaram `<meta name="fixed-layout" content="true"/>`, e
 * sem isso o leitor os trata como texto corrido e a página vira uma imagem enorme numa coluna.
 */
export function detectFixedLayout(opf: string): FixedLayoutInfo {
  const prePaginated = /<meta[^>]*property=["']rendition:layout["'][^>]*>\s*pre-paginated\s*</i.test(opf)
  const fixedFlag =
    /<meta[^>]*name=["']fixed-layout["'][^>]*content=["']true["']/i.test(opf) ||
    /<meta[^>]*content=["']true["'][^>]*name=["']fixed-layout["']/i.test(opf)

  const res =
    /<meta[^>]*name=["']original-resolution["'][^>]*content=["'](\d+)\s*x\s*(\d+)["']/i.exec(opf) ??
    /<meta[^>]*content=["'](\d+)\s*x\s*(\d+)["'][^>]*name=["']original-resolution["']/i.exec(opf)
  const ratio = res ? Number(res[1]) / Number(res[2]) : DEFAULT_RATIO

  return { fixed: prePaginated || fixedFlag, pageRatio: Number.isFinite(ratio) && ratio > 0 ? ratio : DEFAULT_RATIO }
}
