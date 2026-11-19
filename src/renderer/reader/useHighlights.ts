import { useCallback, useEffect, useRef, useState } from 'react'
import type { Book as EpubBook, Rendition } from 'epubjs'
import type { Highlight, Theme } from '../../shared/types'
import { applyHighlights, highlightStyle, normalizeSelectionText } from './highlights'

const TOOLBAR_OFFSET_Y = 46
/** Depois de mudar fonte ou janela o texto reflui; só então os destaques são redesenhados. */
const REFLOW_REDRAW_MS = 1000

export interface ToolbarState {
  mode: 'create' | 'remove'
  x: number
  y: number
}

interface Options {
  bookId: string
  epub: EpubBook | null
  rendition: Rendition | null
  theme: Theme
  fontSize: number
}

export function useHighlights({ bookId, rendition, theme, fontSize }: Options) {
  const [highlights, setHighlights] = useState<Highlight[]>([])
  const [toolbar, setToolbar] = useState<ToolbarState | null>(null)
  const pendingSelection = useRef<{ cfiRange: string; text: string } | null>(null)
  const clickedHighlight = useRef<Highlight | null>(null)
  const highlightsRef = useRef<Highlight[]>([])
  highlightsRef.current = highlights

  useEffect(() => {
    void window.api.listHighlights(bookId).then(setHighlights)
  }, [bookId])

  const onHighlightClick = useCallback((h: Highlight, e: MouseEvent) => {
    clickedHighlight.current = h
    pendingSelection.current = null
    setToolbar({ mode: 'remove', x: e.clientX, y: Math.max(8, e.clientY - TOOLBAR_OFFSET_Y) })
  }, [])

  const redraw = useCallback(() => {
    if (rendition) applyHighlights(rendition, highlightsRef.current, highlightStyle(theme), onHighlightClick)
  }, [rendition, theme, onHighlightClick])

  // Pinta quando abre o livro, quando a lista muda e quando o tema muda.
  useEffect(() => {
    redraw()
  }, [redraw, highlights])

  // Redesenha depois que o texto refluir (fonte nova ou janela redimensionada).
  useEffect(() => {
    if (!rendition) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const later = () => {
      clearTimeout(timer)
      timer = setTimeout(redraw, REFLOW_REDRAW_MS)
    }
    later()
    rendition.on('resized', later)
    return () => {
      clearTimeout(timer)
      rendition.off('resized', later)
    }
  }, [rendition, redraw, fontSize])

  // Seleção de texto → botão "Destacar".
  useEffect(() => {
    if (!rendition) return
    const onSelected = (cfiRange: string, contents: any) => {
      const selection = contents.window.getSelection()
      const text = normalizeSelectionText(selection?.toString() ?? '')
      if (!selection || selection.rangeCount === 0 || !text) return
      const rect = selection.getRangeAt(0).getBoundingClientRect()
      const frame = contents.window.frameElement?.getBoundingClientRect()
      pendingSelection.current = { cfiRange, text }
      clickedHighlight.current = null
      setToolbar({
        mode: 'create',
        x: (frame?.left ?? 0) + rect.left + rect.width / 2,
        y: Math.max(8, (frame?.top ?? 0) + rect.top - TOOLBAR_OFFSET_Y)
      })
    }
    const dismissIfNoSelection = (_e: unknown, contents: any) => {
      if (contents?.window?.getSelection()?.isCollapsed !== false) {
        pendingSelection.current = null
        setToolbar((t) => (t?.mode === 'create' ? null : t))
      }
    }
    const dismiss = () => setToolbar(null)
    rendition.on('selected', onSelected)
    rendition.on('click', dismissIfNoSelection)
    rendition.on('relocated', dismiss)
    return () => {
      rendition.off('selected', onSelected)
      rendition.off('click', dismissIfNoSelection)
      rendition.off('relocated', dismiss)
    }
  }, [rendition])

  const clearSelection = useCallback(() => {
    for (const contents of ((rendition as any)?.getContents?.() ?? []) as any[]) {
      contents.window.getSelection()?.removeAllRanges()
    }
  }, [rendition])

  const removeHighlight = useCallback(
    async (id: string) => {
      const h = highlightsRef.current.find((x) => x.id === id)
      await window.api.removeHighlight(id)
      if (h && rendition) {
        try {
          rendition.annotations.remove(h.cfiRange, 'highlight')
        } catch {
          // já não estava pintado
        }
      }
      setHighlights((list) => list.filter((x) => x.id !== id))
    },
    [rendition]
  )

  /** Ação do botão flutuante: cria o destaque da seleção ou remove o destaque clicado. */
  const toolbarAction = useCallback(async () => {
    const pending = pendingSelection.current
    const clicked = clickedHighlight.current
    setToolbar(null)
    if (pending) {
      pendingSelection.current = null
      clearSelection()
      if (highlightsRef.current.some((h) => h.cfiRange === pending.cfiRange)) return
      const created = await window.api.addHighlight({ bookId, cfiRange: pending.cfiRange, text: pending.text })
      setHighlights((list) => [...list, created])
    } else if (clicked) {
      clickedHighlight.current = null
      await removeHighlight(clicked.id)
    }
  }, [bookId, clearSelection, removeHighlight])

  return { highlights, toolbar, toolbarAction, removeHighlight }
}
