import { useCallback, useEffect, useRef, useState } from 'react'
import type { Book as EpubBook, Rendition } from 'epubjs'
import { CharsPerPageEstimator, computePageInfo, fallbackProgress, type PageInfo } from './pages'

/** Progresso de 0 a 1 de um local reportado pelo epub.js (evento `relocated`). */
export function locationProgress(epub: EpubBook, loc: any): number {
  if (epub.locations.length() > 0) {
    const p = epub.locations.percentageFromCfi(loc.start.cfi)
    return Math.min(1, Math.max(0, Number.isFinite(p) ? p : 0))
  }
  const displayed = loc.start.displayed
  return fallbackProgress({
    index: loc.start.index ?? 0,
    page: displayed?.page ?? 1,
    pages: displayed?.total ?? 1,
    spineLength: (epub.spine as any).items?.length ?? 0
  })
}

/**
 * Página atual, total e porcentagem. O total de páginas é uma estimativa: caracteres do livro
 * divididos pelos caracteres que cabem numa página nesta fonte e neste tamanho de janela.
 */
export function usePageInfo(
  epub: EpubBook | null,
  rendition: Rendition | null,
  charsTotal: number | null,
  fontSize: number
): { info: PageInfo | null; percent: number } {
  const estimator = useRef(new CharsPerPageEstimator())
  const lastLoc = useRef<any>(null)
  const [state, setState] = useState<{ info: PageInfo | null; percent: number }>({ info: null, percent: 0 })

  const recompute = useCallback(() => {
    if (!epub || !rendition || !lastLoc.current) return
    const progress = locationProgress(epub, lastLoc.current)
    const charsPerPage = estimator.current.value()
    const spreadSize: 1 | 2 = (rendition as any).manager?.layout?.divisor === 2 ? 2 : 1
    const info =
      charsTotal && charsPerPage ? computePageInfo({ progress, charsTotal, charsPerPage, spreadSize }) : null
    setState({ info, percent: Math.round(progress * 100) })
  }, [epub, rendition, charsTotal])

  useEffect(() => {
    if (!rendition) return
    const onRelocated = (loc: any) => {
      lastLoc.current = loc
      const contents = (rendition as any).getContents()[0]
      const chars: number = contents?.document?.body?.textContent?.length ?? 0
      estimator.current.add(loc.start.index, chars, loc.start.displayed?.total ?? 0)
      recompute()
    }
    const onResized = () => estimator.current.reset()
    rendition.on('relocated', onRelocated)
    rendition.on('resized', onResized)
    return () => {
      rendition.off('relocated', onRelocated)
      rendition.off('resized', onResized)
    }
  }, [rendition, recompute])

  // Fonte nova: as amostras antigas não valem mais; o próximo `relocated` recomeça a estimativa.
  useEffect(() => {
    estimator.current.reset()
  }, [fontSize])

  // O total de caracteres chegou (ou mudou): recalcula com a última posição conhecida.
  useEffect(() => {
    recompute()
  }, [recompute])

  return state
}
