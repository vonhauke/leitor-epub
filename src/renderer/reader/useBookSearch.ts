import { useCallback, useEffect, useRef, useState } from 'react'
import type { Book as EpubBook } from 'epubjs'
import { MIN_QUERY_LENGTH, searchBook, type SearchResult } from './bookSearch'

export interface SearchState {
  query: string
  status: 'idle' | 'searching' | 'done'
  results: SearchResult[]
  progress: { done: number; total: number }
  /** Mais resultados do que o limite: a lista foi cortada. */
  truncated: boolean
}

const INITIAL: SearchState = {
  query: '',
  status: 'idle',
  results: [],
  progress: { done: 0, total: 0 },
  truncated: false
}

export function useBookSearch(epub: EpubBook | null): { state: SearchState; search(query: string): void } {
  const [state, setState] = useState<SearchState>(INITIAL)
  const token = useRef(0)

  // Livro novo (ou tela fechada): descarta a busca em andamento.
  useEffect(() => {
    setState(INITIAL)
    return () => {
      token.current++
    }
  }, [epub])

  const search = useCallback(
    (raw: string) => {
      const mine = ++token.current
      const query = raw.trim()
      if (!epub || query.length < MIN_QUERY_LENGTH) {
        setState({ ...INITIAL, query: raw })
        return
      }
      setState({ ...INITIAL, query: raw, status: 'searching' })
      void searchBook(epub, query, {
        isCancelled: () => token.current !== mine,
        onProgress: (done, total, results) => {
          if (token.current === mine) setState((s) => ({ ...s, results: [...results], progress: { done, total } }))
        }
      })
        .then(({ results, truncated }) => {
          if (token.current === mine) setState((s) => ({ ...s, status: 'done', results, truncated }))
        })
        .catch(() => {
          if (token.current === mine) setState((s) => ({ ...s, status: 'done' }))
        })
    },
    [epub]
  )

  return { state, search }
}
