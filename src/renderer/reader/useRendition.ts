import { useEffect, useRef, useState, type RefObject } from 'react'
import ePub from 'epubjs'
import type { Book as EpubBook, Rendition } from 'epubjs'
import type { Book } from '../../shared/types'
import { applyReaderStyle, PAGE_GAP, type ReaderStyle } from './readerStyle'
import { withTimeout } from './withTimeout'

const OPEN_TIMEOUT_MS = 30_000

export interface RenditionState {
  /** Tamanho da fonte (%) já aplicado quando o livro foi aberto. */
  initialFontSize: number
  epub: EpubBook | null
  rendition: Rendition | null
  /** Registro do livro na biblioteca (título, posição salva etc.). */
  record: Book | null
  ready: boolean
  error: string | null
}

const INITIAL: RenditionState = {
  initialFontSize: 100,
  epub: null,
  rendition: null,
  record: null,
  ready: false,
  error: null
}

export function useRendition(
  bookId: string,
  container: RefObject<HTMLElement | null>,
  style: ReaderStyle
): RenditionState {
  const [state, setState] = useState<RenditionState>(INITIAL)
  // O estilo só vale na abertura; mudanças depois são aplicadas pela tela de leitura.
  const styleRef = useRef(style)
  styleRef.current = style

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
        // `opened` (e não `ready`): `ready` também espera o índice do livro, e um índice quebrado
        // ou ausente do zip nunca resolve. O índice é tratado à parte, na tela de leitura.
        await withTimeout(epub.opened, OPEN_TIMEOUT_MS, 'O livro demorou demais para abrir.')
        if (disposed || !container.current) return

        // `gap` é lido pelo epub.js mas falta nos tipos de RenditionOptions.
        const options: Parameters<EpubBook['renderTo']>[1] & { gap: number } = {
          width: '100%',
          height: '100%',
          flow: 'paginated',
          spread: 'auto',
          minSpreadWidth: 800,
          gap: PAGE_GAP,
          allowScriptedContent: false
        }
        const rendition = epub.renderTo(container.current, options)
        const openStyle = styleRef.current
        applyReaderStyle(rendition, openStyle)
        try {
          await rendition.display(record.location ?? undefined)
        } catch {
          // posição salva inválida: abre do começo
          await rendition.display()
        }
        if (disposed) return
        void window.api.markOpened(bookId)
        setState({ initialFontSize: openStyle.fontSize, epub, rendition, record, ready: true, error: null })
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
