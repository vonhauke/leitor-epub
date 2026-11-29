import { useEffect, useMemo, useState } from 'react'
import type { Book as EpubBook, Rendition } from 'epubjs'
import { pagesLeftInChapter, sectionStartProgress, tocStartIndexes } from './chapter'
import type { PageInfo } from './pages'
import type { TocEntry } from './toc'

interface Where {
  index: number
  page: number
  total: number
  /** Páginas por tela: 2 quando as duas colunas estão em uso. */
  perView: 1 | 2
}

/**
 * Quantas páginas faltam, depois das que estão na tela, para acabar o capítulo atual (o capítulo
 * termina onde começa o próximo item do índice). Dentro da seção atual a conta usa as páginas reais
 * do epub.js; só o que passa para as seções seguintes é estimado, na mesma escala do rodapé.
 * `null` quando não dá para calcular (sem índice, ou estimativa ainda não pronta).
 */
export function useChaptersLeft(
  epub: EpubBook | null,
  rendition: Rendition | null,
  toc: TocEntry[],
  info: PageInfo | null,
  charsTotal: number | null,
  fixedLayout: boolean
): number | null {
  const [where, setWhere] = useState<Where | null>(null)

  useEffect(() => {
    if (!rendition) return
    const onRelocated = (loc: any) => {
      const end = loc.end ?? loc.start
      const perView: 1 | 2 = (rendition as any).manager?.layout?.divisor === 2 ? 2 : 1
      setWhere({ index: end?.index ?? 0, page: end?.displayed?.page ?? 1, total: end?.displayed?.total ?? 1, perView })
    }
    rendition.on('relocated', onRelocated)
    return () => {
      rendition.off('relocated', onRelocated)
    }
  }, [rendition])

  const starts = useMemo(() => {
    if (!epub) return []
    return tocStartIndexes(toc, (href) => {
      try {
        const section = epub.spine.get(href) as any
        return section ? (section.index as number) : null
      } catch {
        return null
      }
    })
  }, [epub, toc])

  // `charsTotal` só existe depois que as posições do livro terminaram de ser geradas.
  const startProgress = useMemo(() => {
    if (!epub || charsTotal === null) return null
    const count = epub.locations.length()
    const cfis: string[] = []
    for (let i = 0; i < count; i++) cfis.push(String(epub.locations.cfiFromLocation(i)))
    const bases = ((epub.spine as any).spineItems as any[]).map((s) => s.cfiBase as string)
    return sectionStartProgress(cfis, bases)
  }, [epub, charsTotal])

  return useMemo(() => {
    if (!epub || !where || starts.length === 0) return null
    return pagesLeftInChapter({
      endIndex: where.index,
      sectionPage: where.page,
      sectionTotal: where.total,
      starts,
      spineLength: ((epub.spine as any).spineItems as unknown[]).length,
      startProgress,
      totalPages: info?.totalPages ?? null,
      pagesPerView: where.perView,
      pagePerSection: fixedLayout
    })
  }, [epub, where, starts, startProgress, info, fixedLayout])
}
