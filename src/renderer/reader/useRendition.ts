import { useEffect, useState, type RefObject } from 'react'
import ePub from 'epubjs'
import type { Book as EpubBook, Rendition } from 'epubjs'
import type { Book } from '../../shared/types'

export interface RenditionState {
  epub: EpubBook | null
  rendition: Rendition | null
  /** Registro do livro na biblioteca (título, posição salva etc.). */
  record: Book | null
  ready: boolean
  error: string | null
}

const INITIAL: RenditionState = { epub: null, rendition: null, record: null, ready: false, error: null }

export function useRendition(bookId: string, container: RefObject<HTMLElement | null>): RenditionState {
  const [state, setState] = useState<RenditionState>(INITIAL)

  useEffect(() => {
    let disposed = false
    let epub: EpubBook | undefined
    setState(INITIAL)

    ;(async () => {
      try {
        const [bytes, books] = await Promise.all([window.api.readBook(bookId), window.api.list()])
        const record = books.find((b) => b.id === bookId) ?? null
        if (!record) throw new Error('Livro não encontrado na biblioteca.')
        epub = ePub(bytes)
        await epub.ready
        if (disposed || !container.current) return

        const rendition = epub.renderTo(container.current, {
          width: '100%',
          height: '100%',
          flow: 'paginated',
          spread: 'auto',
          minSpreadWidth: 900,
          allowScriptedContent: false
        })
        try {
          await rendition.display(record.location ?? undefined)
        } catch {
          // posição salva inválida: abre do começo
          await rendition.display()
        }
        if (disposed) return
        void window.api.markOpened(bookId)
        setState({ epub, rendition, record, ready: true, error: null })
      } catch {
        if (!disposed) setState({ ...INITIAL, error: 'Não foi possível abrir este livro.' })
      }
    })()

    return () => {
      disposed = true
      epub?.destroy()
    }
  }, [bookId, container])

  return state
}
