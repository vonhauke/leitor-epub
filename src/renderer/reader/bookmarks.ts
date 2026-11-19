import type { Bookmark } from '../../shared/types'

/**
 * Marcador cuja posição cai dentro da tela atual (do início ao fim, inclusive).
 * `compare` compara duas CFIs (negativo, zero ou positivo), como o EpubCFI.compare.
 */
export function findBookmarkAt(
  bookmarks: Bookmark[],
  startCfi: string,
  endCfi: string,
  compare: (a: string, b: string) => number
): Bookmark | undefined {
  return bookmarks.find((m) => compare(m.cfi, startCfi) >= 0 && compare(m.cfi, endCfi) <= 0)
}

export function sortBookmarks(bookmarks: Bookmark[]): Bookmark[] {
  return [...bookmarks].sort((a, b) => a.progress - b.progress)
}
