import { useEffect } from 'react'
import type { Rendition } from 'epubjs'

/** Os `span` que envolvem o texto anterior à página têm esta classe; o epub.js os ignora nos CFIs. */
export const SPEECH_SKIP_CLASS = 'leitor-speech-skip'
const HIDDEN_ATTR = 'data-leitor-before-page'

/** Desfaz o que `hideContentBeforePage` fez (atributos e `span`s), deixando o DOM como no livro. */
export function clearSpeechMarks(doc: Document): void {
  doc.querySelectorAll(`[${HIDDEN_ATTR}]`).forEach((el) => {
    el.removeAttribute(HIDDEN_ATTR)
    el.removeAttribute('aria-hidden')
  })
  doc.querySelectorAll(`span.${SPEECH_SKIP_CLASS}`).forEach((span) => {
    const parent = span.parentNode
    if (!parent) return
    while (span.firstChild) parent.insertBefore(span.firstChild, span)
    parent.removeChild(span)
    parent.normalize()
  })
}

function wrapSkippedText(doc: Document, text: Text): void {
  if (!text.data.trim()) return
  const span = doc.createElement('span')
  span.className = SPEECH_SKIP_CLASS
  span.setAttribute('aria-hidden', 'true')
  text.parentNode?.insertBefore(span, text)
  span.appendChild(text)
}

/** Primeiro texto (com conteúdo) que não está escondido da acessibilidade. */
function firstExposedText(doc: Document): Text | null {
  if (!doc.body) return null
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT)
  let node: Node | null
  while ((node = walker.nextNode())) {
    const text = node as Text
    if (text.data.trim() && !text.parentElement?.closest('[aria-hidden="true"]')) return text
  }
  return null
}

/**
 * O epub.js carrega o capítulo inteiro num iframe e só desloca a vista para mostrar a página.
 * O "Falar tela" do macOS lê a árvore de acessibilidade, então começaria no início do capítulo.
 * Aqui escondemos da acessibilidade (aria-hidden) tudo o que vem antes do início da página
 * atual, inclusive a parte de um parágrafo que começa na página anterior; o resto continua
 * exposto, então a leitura segue até o fim do capítulo.
 *
 * Devolve o primeiro texto que continua exposto (onde a leitura deve começar).
 */
export function hideContentBeforePage(doc: Document, pageStart: Range): Text | null {
  const walk = (parent: Node): void => {
    for (const child of Array.from(parent.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child as Text
        if (pageStart.comparePoint(text, text.length) < 0) {
          wrapSkippedText(doc, text)
        } else if (pageStart.comparePoint(text, 0) < 0) {
          // a página começa no meio deste texto
          const offset = pageStart.startContainer === text ? pageStart.startOffset : 0
          if (offset > 0) {
            text.splitText(offset)
            wrapSkippedText(doc, text)
          }
        }
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as Element
        const r = doc.createRange()
        r.selectNodeContents(el)
        if (pageStart.comparePoint(r.endContainer, r.endOffset) < 0) {
          el.setAttribute('aria-hidden', 'true')
          el.setAttribute(HIDDEN_ATTR, '')
        } else if (pageStart.comparePoint(r.startContainer, r.startOffset) < 0) {
          walk(el) // começa antes da página e termina nela ou depois
        }
      }
    }
  }
  if (doc.body) walk(doc.body)
  return firstExposedText(doc)
}

/**
 * Um clique no texto deixa um cursor (seleção sem extensão) no meio da página, e o "Falar tela"
 * passa a ler a partir dele. Mantemos o cursor no começo da página; uma seleção de verdade
 * (texto marcado pelo leitor) nunca é tocada.
 */
function placeCaret(contents: any, at: Text | null): void {
  const selection: Selection | null = contents.window.getSelection()
  if (!selection || !at || !selection.isCollapsed) return
  const caret = contents.document.createRange()
  caret.setStart(at, 0)
  caret.collapse(true)
  selection.removeAllRanges()
  selection.addRange(caret)
}

export function useSpeechAnchor(rendition: Rendition | null): void {
  useEffect(() => {
    if (!rendition) return
    const firstText = new WeakMap<object, Text | null>()

    const update = (loc: { start?: { cfi?: string } }) => {
      const cfi = loc?.start?.cfi
      if (!cfi) return
      for (const contents of rendition.getContents() as unknown as any[]) {
        try {
          clearSpeechMarks(contents.document)
          const range: Range | undefined = contents.range(cfi, SPEECH_SKIP_CLASS)
          if (!range) continue
          const start = range.cloneRange()
          start.collapse(true)
          const first = hideContentBeforePage(contents.document, start)
          firstText.set(contents, first)
          placeCaret(contents, first)
        } catch {
          // a posição pertence a outra seção: nada a esconder nesta
        }
      }
    }
    const refresh = () => {
      const loc = rendition.currentLocation() as any
      if (loc?.start) update(loc)
    }
    // Depois de um clique simples (sem texto marcado) devolve o cursor ao começo da página.
    const afterClick = (_e: unknown, contents: any) => {
      setTimeout(() => {
        try {
          const first = firstText.get(contents) ?? null
          if (first && first.isConnected) placeCaret(contents, first)
        } catch {
          // iframe já descartado
        }
      }, 0)
    }
    rendition.on('relocated', update)
    rendition.on('resized', refresh)
    rendition.on('mouseup', afterClick)
    return () => {
      rendition.off('relocated', update)
      rendition.off('resized', refresh)
      rendition.off('mouseup', afterClick)
    }
  }, [rendition])
}
