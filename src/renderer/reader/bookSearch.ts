import type { Book as EpubBook } from 'epubjs'
import { searchSegments } from './search'

export interface SearchResult {
  id: string
  /** CFI do trecho encontrado (usada para ir até ele e destacá-lo). */
  cfi: string
  /** Arquivo do capítulo onde foi encontrado (para achar o nome no índice). */
  href: string
  before: string
  match: string
  after: string
}

export const MAX_RESULTS = 200
export const MIN_QUERY_LENGTH = 2

const SHOW_TEXT = 4

function textNodes(doc: Document): Text[] {
  const root = doc.body ?? doc.documentElement
  const walker = doc.createTreeWalker(root, SHOW_TEXT)
  const nodes: Text[] = []
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const tag = n.parentElement?.localName
    if (tag === 'script' || tag === 'style') continue
    nodes.push(n as Text)
  }
  return nodes
}

interface Options {
  onProgress(done: number, total: number, results: SearchResult[]): void
  isCancelled(): boolean
}

/** Busca `query` em todos os capítulos do livro, um de cada vez, sem travar a tela. */
export async function searchBook(
  epub: EpubBook,
  query: string,
  { onProgress, isCancelled }: Options
): Promise<{ results: SearchResult[]; truncated: boolean }> {
  const sections = (epub.spine as any).spineItems as any[]
  const request = (epub as any).load.bind(epub)
  const results: SearchResult[] = []
  let truncated = false

  for (let i = 0; i < sections.length && !truncated; i++) {
    if (isCancelled()) break
    const section = sections[i]
    try {
      await section.load(request)
      const doc: Document = section.document
      const nodes = textNodes(doc)
      for (const hit of searchSegments(nodes.map((n) => n.data), query)) {
        if (results.length >= MAX_RESULTS) {
          truncated = true
          break
        }
        const range = doc.createRange()
        range.setStart(nodes[hit.startSeg], hit.startOffset)
        range.setEnd(nodes[hit.endSeg], hit.endOffset)
        results.push({
          id: `${i}-${results.length}`,
          cfi: section.cfiFromRange(range),
          href: section.href,
          before: hit.before,
          match: hit.match,
          after: hit.after
        })
      }
    } catch {
      // capítulo ilegível: segue para o próximo
    } finally {
      section.unload()
    }
    onProgress(i + 1, sections.length, results)
    // devolve o controle à tela entre os capítulos
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  return { results, truncated }
}
