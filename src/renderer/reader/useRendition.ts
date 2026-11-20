import { useEffect, useRef, useState, type RefObject } from 'react'
import ePub from 'epubjs'
import type { Book as EpubBook, Rendition } from 'epubjs'
import type { Book } from '../../shared/types'
import { applyFixedLayoutStyle, applyReaderStyle, PAGE_GAP, type ReaderStyle } from './readerStyle'
import { detectFixedLayout } from './fixedLayout'
import { withTimeout } from './withTimeout'
import { SPEECH_SKIP_CLASS } from './speechAnchor'

const OPEN_TIMEOUT_MS = 30_000

export interface RenditionState {
  /** Tamanho da fonte (%) já aplicado quando o livro foi aberto. */
  initialFontSize: number
  epub: EpubBook | null
  rendition: Rendition | null
  /** Registro do livro na biblioteca (título, posição salva etc.). */
  record: Book | null
  ready: boolean
  /** Páginas em imagem (quadrinhos, escaneados): não há texto para trocar fonte ou cor. */
  fixedLayout: boolean
  error: string | null
}

const INITIAL: RenditionState = {
  initialFontSize: 100,
  epub: null,
  rendition: null,
  record: null,
  ready: false,
  fixedLayout: false,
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

        // O epub.js só reconhece `rendition:layout`; lemos o OPF para pegar também `fixed-layout`.
        const opf = await epub.archive.getText('/' + (epub.container as unknown as { packagePath: string }).packagePath).catch(() => '')
        const { fixed, pageRatio } = detectFixedLayout(opf ?? '')
        // Classe e proporção ANTES do renderTo: o epub.js mede o contêiner ao criar a visualização.
        container.current.classList.toggle('fixed-layout', fixed)
        container.current.style.setProperty('--page-ratio', String(pageRatio))
        if (disposed) return

        // `gap` é lido pelo epub.js mas falta nos tipos de RenditionOptions.
        const options: Parameters<EpubBook['renderTo']>[1] & { gap: number; ignoreClass: string } = {
          // spans da fala (speechAnchor) não contam nos CFIs: posições e destaques não se deslocam
          ignoreClass: SPEECH_SKIP_CLASS,
          width: '100%',
          height: '100%',
          flow: 'paginated',
          spread: 'auto',
          minSpreadWidth: fixed ? 400 : 800,
          gap: PAGE_GAP,
          ...(fixed ? { layout: 'pre-paginated' } : {}),
          allowScriptedContent: false
        }
        const rendition = epub.renderTo(container.current, options)
        const openStyle = styleRef.current
        if (fixed) applyFixedLayoutStyle(rendition)
        else applyReaderStyle(rendition, openStyle)
        try {
          await rendition.display(record.location ?? undefined)
        } catch {
          // posição salva inválida: abre do começo
          await rendition.display()
        }
        if (disposed) return
        void window.api.markOpened(bookId)
        setState({ initialFontSize: openStyle.fontSize, epub, rendition, record, ready: true, fixedLayout: fixed, error: null })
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
