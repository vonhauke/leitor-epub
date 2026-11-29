import type { TocEntry } from './toc'

/**
 * Seções (na ordem de leitura) em que começa algum item do índice. Itens de qualquer nível contam:
 * o capítulo atual termina onde começa o próximo item do índice.
 */
export function tocStartIndexes(entries: TocEntry[], indexOfHref: (href: string) => number | null): number[] {
  const found = new Set<number>()
  const walk = (list: TocEntry[]) => {
    for (const entry of list) {
      const i = indexOfHref(entry.href)
      if (i !== null && i >= 0) found.add(i)
      walk(entry.subitems ?? [])
    }
  }
  walk(entries)
  return [...found].sort((a, b) => a - b)
}

/**
 * Progresso (0 a 1) em que cada seção começa, a partir das posições geradas pelo epub.js
 * (`epubcfi(/6/8[id]!/4/2/1:0)`, uma a cada ~1000 caracteres). `null` para seção sem posições.
 */
export function sectionStartProgress(locationCfis: string[], sectionBases: string[]): Array<number | null> {
  const first = new Map<string, number>()
  locationCfis.forEach((cfi, i) => {
    const m = /^epubcfi\(([^!]+)!/.exec(cfi)
    if (m && !first.has(m[1])) first.set(m[1], i)
  })
  const denominator = locationCfis.length - 1
  return sectionBases.map((base) => {
    const i = first.get(base)
    return i === undefined || denominator <= 0 ? null : i / denominator
  })
}

/** Primeira seção, a partir de `from`, que tem posições (isto é, texto); `null` se não houver. */
function firstProgressFrom(startProgress: Array<number | null>, from: number): number | null {
  for (let j = from; j < startProgress.length; j++) {
    const p = startProgress[j]
    if (p !== null && p !== undefined) return p
  }
  return null
}

/** Progresso (0 a 1) em que o capítulo da seção `current` termina (1 = fim do livro). */
export function chapterEndProgress(starts: number[], startProgress: Array<number | null>, current: number): number {
  const next = starts.find((s) => s > current)
  if (next === undefined) return 1
  return firstProgressFrom(startProgress, next) ?? 1
}

export interface PagesLeftInput {
  /** Seção da última página visível e a página dela, como o epub.js informa (valores reais). */
  endIndex: number
  sectionPage: number
  sectionTotal: number
  /** Seções em que começa cada item do índice, em ordem. */
  starts: number[]
  spineLength: number
  /** Progresso em que cada seção começa; `null` enquanto as posições do livro não ficam prontas. */
  startProgress: Array<number | null> | null
  /** Total estimado de páginas do livro (para seções que ainda não foram diagramadas). */
  totalPages: number | null
  /** Páginas por tela (1 ou 2): uma seção, por curta que seja, ocupa ao menos uma tela inteira. */
  pagesPerView?: 1 | 2
  /** Livro de páginas-imagem: cada seção é uma página. */
  pagePerSection?: boolean
}

/**
 * Páginas que faltam, depois das visíveis, para acabar o capítulo (o fim é o começo do próximo item
 * do índice). Na seção atual a conta é exata; só o que passa para as seções seguintes é estimado.
 */
export function pagesLeftInChapter(i: PagesLeftInput): number | null {
  const next = i.starts.find((s) => s > i.endIndex)
  const chapterEnd = next ?? i.spineLength // primeira seção que já não é deste capítulo
  const following = Math.max(0, chapterEnd - i.endIndex - 1) // seções do capítulo depois da atual
  if (i.pagePerSection) return following

  const inSection = Math.max(0, i.sectionTotal - i.sectionPage)
  if (following === 0) return inSection
  if (!i.startProgress || !i.totalPages) return null

  // Cada seção começa numa tela nova, então ocupa pelo menos uma tela; o resto vem do tamanho do texto.
  const minimum = i.pagesPerView ?? 1
  let estimated = 0
  for (let j = i.endIndex + 1; j < chapterEnd; j++) {
    const start = i.startProgress[j]
    if (start === null || start === undefined) {
      estimated += minimum
      continue
    }
    const end = firstProgressFrom(i.startProgress, j + 1) ?? 1
    estimated += Math.max(minimum, Math.round((end - start) * i.totalPages))
  }
  return inSection + estimated
}

export function formatPagesLeft(n: number): string {
  if (n <= 0) return 'última página do capítulo'
  if (n === 1) return 'falta 1 página no capítulo'
  return `faltam ${n} páginas no capítulo`
}
