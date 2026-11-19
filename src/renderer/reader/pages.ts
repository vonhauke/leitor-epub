export interface PageInfo {
  firstPage: number
  lastPage: number
  totalPages: number
  percent: number
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

export function computePageInfo(i: {
  progress: number
  charsTotal: number
  charsPerPage: number
  spreadSize: 1 | 2
}): PageInfo {
  const totalPages =
    i.charsTotal > 0 && i.charsPerPage > 0 ? Math.max(1, Math.ceil(i.charsTotal / i.charsPerPage)) : 1
  const progress = clamp(i.progress, 0, 1)
  const firstPage = clamp(Math.floor(progress * totalPages) + 1, 1, totalPages)
  const lastPage = Math.min(firstPage + i.spreadSize - 1, totalPages)
  return { firstPage, lastPage, totalPages, percent: Math.round(progress * 100) }
}

export function formatFooter(info: PageInfo): string {
  const pages =
    info.firstPage === info.lastPage
      ? `Página ${info.firstPage}`
      : `Páginas ${info.firstPage}–${info.lastPage}`
  return `${pages} de ${info.totalPages} · ${info.percent}%`
}

/** Progresso grosseiro por capítulo, usado enquanto as posições do livro ainda não foram calculadas. */
export function fallbackProgress(p: { index: number; page: number; pages: number; spineLength: number }): number {
  if (p.spineLength <= 0 || p.pages <= 0) return 0
  return clamp((p.index + (p.page - 1) / p.pages) / p.spineLength, 0, 1)
}

/** Estima quantos caracteres cabem numa página pela média ponderada das seções já vistas. */
export class CharsPerPageEstimator {
  private samples = new Map<number, { chars: number; pages: number }>()

  add(sectionIndex: number, chars: number, pages: number): void {
    if (chars <= 0 || pages <= 0) return
    this.samples.set(sectionIndex, { chars, pages })
  }

  value(): number | null {
    let chars = 0
    let pages = 0
    for (const s of this.samples.values()) {
      chars += s.chars
      pages += s.pages
    }
    return pages > 0 ? chars / pages : null
  }

  reset(): void {
    this.samples.clear()
  }
}
