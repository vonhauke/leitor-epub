import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EpubCFI } from 'epubjs'
import type { Bookmark } from '../../shared/types'
import { clampFontSize, FONT_STEP, themes } from '../theme/themes'
import { useSettings } from '../theme/ThemeProvider'
import { ThemeSwitcher } from '../theme/ThemeSwitcher'
import { keyAction, type PageAction } from './navigation'
import { useIdleVisible } from './useIdle'
import { useRendition } from './useRendition'
import { updateReaderTextColor } from './readerStyle'
import { useLocations } from './useLocations'
import { useSpeechAnchor } from './speechAnchor'
import { locationProgress, usePageInfo } from './usePageInfo'
import { PageFooter } from './PageFooter'
import { SearchPanel } from './SearchPanel'
import { useBookSearch } from './useBookSearch'
import { useChaptersLeft } from './useChaptersLeft'
import type { SearchResult } from './bookSearch'
import { SidePanel } from './SidePanel'
import { TocList } from './TocList'
import { chapterForHref, toTocEntries, type TocEntry } from './toc'
import { BookmarksList } from './BookmarksList'
import { findBookmarkAt, sortBookmarks } from './bookmarks'
import { HighlightsList } from './HighlightsList'
import { SelectionToolbar } from './SelectionToolbar'
import { highlightStyle, sortHighlights } from './highlights'
import { useHighlights } from './useHighlights'
import './reader.css'

const SAVE_DEBOUNCE_MS = 500
const CONTROLS_IDLE_MS = 2500
const REFLOW_SETTLE_MS = 700
const SEARCH_HIT_MS = 6000
const SEARCH_FONTS_WAIT_MS = 1000

const isTyping = (target: unknown) => {
  const el = target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable === true)
}

export function ReaderScreen({ bookId, onClose }: { bookId: string; onClose(): void }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const { settings, setFontSize } = useSettings()
  const { epub, rendition, record, ready, error, initialFontSize, fixedLayout } = useRendition(bookId, stageRef, {
    fontSize: settings.fontSize,
    textColor: themes[settings.theme].text
  })
  const [menuOpen, setMenuOpen] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const [panelTab, setPanelTab] = useState('toc')
  const [toc, setToc] = useState<TocEntry[]>([])
  const { visible, poke } = useIdleVisible(CONTROLS_IDLE_MS, menuOpen)
  const { charsTotal } = useLocations(epub)
  const { info, percent } = usePageInfo(epub, rendition, charsTotal, settings.fontSize)
  const pagesLeft = useChaptersLeft(epub, rendition, toc, info, charsTotal, fixedLayout)
  const { state: searchState, search } = useBookSearch(epub)

  useSpeechAnchor(rendition)

  const turn = useCallback(
    (action: PageAction) => {
      if (!rendition) return
      void (action === 'next' ? rendition.next() : rendition.prev())
    },
    [rendition]
  )

  // Índice do livro.
  useEffect(() => {
    if (!epub) return
    let cancelled = false
    epub.loaded.navigation
      .then((nav) => {
        if (!cancelled) setToc(toTocEntries(nav.toc as any))
      })
      .catch(() => {
        if (!cancelled) setToc([])
      })
    return () => {
      cancelled = true
    }
  }, [epub])

  const goToToc = (href: string) => {
    void rendition?.display(href)
    setPanelOpen(false)
  }

  // Marcadores de página.
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [where, setWhere] = useState<{ start: string; end: string; href: string; progress: number } | null>(null)
  const cfiCompare = useMemo(() => {
    const cfi = new EpubCFI()
    return (a: string, b: string) => cfi.compare(a, b)
  }, [])

  useEffect(() => {
    void window.api.listBookmarks(bookId).then(setBookmarks)
  }, [bookId])

  useEffect(() => {
    if (!rendition || !epub) return
    const onRelocated = (loc: any) =>
      setWhere({
        start: loc.start.cfi,
        end: loc.end.cfi,
        href: loc.start.href,
        progress: locationProgress(epub, loc)
      })
    rendition.on('relocated', onRelocated)
    return () => {
      rendition.off('relocated', onRelocated)
    }
  }, [rendition, epub])

  const currentBookmark = where ? findBookmarkAt(bookmarks, where.start, where.end, cfiCompare) : undefined

  const removeBookmark = async (id: string) => {
    await window.api.removeBookmark(id)
    setBookmarks((list) => list.filter((m) => m.id !== id))
  }

  const toggleBookmark = async () => {
    if (!where) return
    if (currentBookmark) {
      await removeBookmark(currentBookmark.id)
      return
    }
    const created = await window.api.addBookmark({
      bookId,
      cfi: where.start,
      chapter: chapterForHref(toc, where.href),
      progress: where.progress
    })
    setBookmarks((list) => [...list, created])
  }

  const goToCfi = (cfi: string) => {
    void rendition?.display(cfi)
    setPanelOpen(false)
  }

  // Resultado da busca: vai até o trecho e o destaca por alguns segundos.
  const searchHit = useRef<{ cfi: string; timer: ReturnType<typeof setTimeout> } | null>(null)
  const clearSearchHit = useCallback(() => {
    const hit = searchHit.current
    if (!hit) return
    clearTimeout(hit.timer)
    try {
      rendition?.annotations.remove(hit.cfi, 'highlight')
    } catch {
      // o trecho já saiu da tela
    }
    searchHit.current = null
  }, [rendition])

  useEffect(() => clearSearchHit, [clearSearchHit])

  const goToSearchResult = async (r: SearchResult) => {
    setPanelOpen(false)
    if (!rendition) return
    clearSearchHit()
    try {
      await rendition.display(r.cfi)
      // O epub.js calcula a posição do destaque uma única vez: espera as fontes embutidas do livro
      // (que mudam o texto de lugar ao carregar), mas sem travar se demorarem.
      const doc = (rendition.getContents() as unknown as Array<{ document?: Document }>)[0]?.document
      await Promise.race([doc?.fonts?.ready, new Promise((resolve) => setTimeout(resolve, SEARCH_FONTS_WAIT_MS))])
      rendition.annotations.highlight(r.cfi, {}, () => {}, 'app-highlight', highlightStyle(settings.theme))
      searchHit.current = { cfi: r.cfi, timer: setTimeout(clearSearchHit, SEARCH_HIT_MS) }
    } catch {
      // posição inválida: fica onde estava
    }
  }

  const openSearch = useCallback(() => {
    setPanelTab('search')
    setPanelOpen(true)
  }, [])

  // Destaques de trechos.
  const { highlights, toolbar, toolbarAction, removeHighlight } = useHighlights({
    bookId,
    epub,
    rendition,
    theme: settings.theme,
    fontSize: settings.fontSize
  })
  const highlightRows = sortHighlights(highlights, cfiCompare).map((h) => ({
    id: h.id,
    cfiRange: h.cfiRange,
    text: h.text,
    chapter: chapterForHref(toc, (epub?.spine.get(h.cfiRange) as any)?.href ?? '')
  }))

  // Cores do tema (a tipografia e a cor iniciais já foram aplicadas antes da primeira exibição).
  useEffect(() => {
    if (!rendition) return
    updateReaderTextColor(rendition, themes[settings.theme].text)
  }, [rendition, settings.theme])

  // Ponto de ancoragem: último trecho que o leitor realmente alcançou lendo. Mudar a fonte
  // reflui o texto; reposicionar sempre a partir da página atual faria o texto "andar para trás"
  // a cada passo, então reposicionamos a partir da âncora.
  const anchor = useRef<string | null>(null)
  const ignoreRelocateUntil = useRef(0)

  const appliedFont = useRef<number | null>(null)

  useEffect(() => {
    if (!rendition) return
    // Na abertura o tamanho já foi aplicado antes da primeira exibição; só reflui se mudou.
    if (appliedFont.current === null) appliedFont.current = initialFontSize
    if (appliedFont.current === settings.fontSize) return
    appliedFont.current = settings.fontSize
    const current: string | undefined = (rendition.currentLocation() as any)?.start?.cfi
    const cfi = anchor.current ?? current
    ignoreRelocateUntil.current = Date.now() + REFLOW_SETTLE_MS
    rendition.themes.fontSize(`${settings.fontSize}%`)
    if (cfi) void rendition.display(cfi)
  }, [rendition, settings.fontSize, initialFontSize])

  // Posição de leitura: grava com debounce e garante gravação ao sair.
  const pending = useRef<{ location: string; progress: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const flush = useCallback(() => {
    clearTimeout(timer.current)
    if (pending.current) {
      void window.api.saveProgress(bookId, pending.current)
      pending.current = null
    }
  }, [bookId])

  useEffect(() => {
    if (!rendition || !epub) return
    const onRelocated = (loc: any) => {
      const cfi: string = loc.start.cfi
      const progress = locationProgress(epub, loc)
      if (Date.now() >= ignoreRelocateUntil.current) anchor.current = cfi
      pending.current = { location: cfi, progress }
      clearTimeout(timer.current)
      timer.current = setTimeout(flush, SAVE_DEBOUNCE_MS)
    }
    rendition.on('relocated', onRelocated)
    window.addEventListener('beforeunload', flush)
    return () => {
      rendition.off('relocated', onRelocated)
      window.removeEventListener('beforeunload', flush)
      flush()
    }
  }, [rendition, epub, flush])

  // Teclado (dentro e fora do iframe do livro) e mouse (para mostrar os controles).
  useEffect(() => {
    const onKey = (e: { key: string; preventDefault(): void; target?: unknown; ctrlKey?: boolean; metaKey?: boolean }) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        openSearch()
        return
      }
      // Espaço e setas valem para digitar na busca, não para virar a página.
      if (isTyping(e.target)) return
      const action = keyAction(e.key)
      if (action) {
        e.preventDefault()
        turn(action)
      }
    }
    window.addEventListener('keydown', onKey)
    rendition?.on('keydown', onKey)
    rendition?.on('mousemove', poke)
    return () => {
      window.removeEventListener('keydown', onKey)
      rendition?.off('keydown', onKey)
      rendition?.off('mousemove', poke)
    }
  }, [rendition, turn, poke, openSearch])

  // Os ouvintes de 'relocated' só existem depois que o livro foi exibido pela primeira vez e
  // perderiam esse evento (rodapé em 0%, marcador desabilitado até virar a página). Este efeito
  // fica depois de todos os que se inscrevem e pede ao epub.js que reemita a posição atual.
  useEffect(() => {
    if (rendition) void rendition.reportLocation()
  }, [rendition])

  const close = () => {
    flush()
    onClose()
  }

  return (
    <div className="reader" onMouseMove={poke}>
      <div className={`reader-top ${visible ? 'visible' : ''}`} aria-hidden={!visible}>
        <button className="reader-back" onClick={close}>‹ Biblioteca</button>
        <div className="reader-title" aria-hidden="true">{record?.title}</div>
        <div className="reader-tools">
          <button aria-label="Buscar no livro" onClick={openSearch}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="6.5" cy="6.5" r="4.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M10.2 10.2L14.5 14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
          <button
            aria-label={currentBookmark ? 'Remover marcador desta página' : 'Marcar esta página'}
            aria-pressed={!!currentBookmark}
            disabled={!where}
            onClick={toggleBookmark}
          >
            <svg width="14" height="18" viewBox="0 0 14 18" aria-hidden="true">
              <path
                d="M1.5 1.5h11v15l-5.5-4-5.5 4z"
                fill={currentBookmark ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button aria-label="Índice, destaques e marcadores" onClick={() => setPanelOpen(true)}>☰</button>
          <button aria-label="Aparência e tamanho da fonte" onClick={() => setMenuOpen((o) => !o)}>Aa</button>
          {menuOpen && (
            <div className="reader-menu" role="menu">
              {fixedLayout ? (
                <p className="fixed-note">As páginas deste livro são imagens: o tamanho do texto não pode ser alterado.</p>
              ) : (
                <div className="font-row">
                  <button aria-label="Diminuir fonte" disabled={settings.fontSize <= 70} onClick={() => setFontSize(clampFontSize(settings.fontSize - FONT_STEP))}>A−</button>
                  <span>{settings.fontSize}%</span>
                  <button aria-label="Aumentar fonte" disabled={settings.fontSize >= 200} onClick={() => setFontSize(clampFontSize(settings.fontSize + FONT_STEP))}>A+</button>
                </div>
              )}
              <ThemeSwitcher />
            </div>
          )}
        </div>
      </div>

      <div className="reader-stage" ref={stageRef} />
      {currentBookmark && <div className="bookmark-ribbon" data-testid="bookmark-ribbon" />}
      {toolbar && <SelectionToolbar mode={toolbar.mode} x={toolbar.x} y={toolbar.y} onAction={toolbarAction} />}
      {ready && <PageFooter info={info} percent={percent} pagesLeft={pagesLeft} />}
      {/* Sem foco no clique: um botão focado muda o ponto de onde o "Falar tela" começa a ler. */}
      <button className="edge edge-left" aria-label="Página anterior" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => turn('prev')} />
      <button className="edge edge-right" aria-label="Próxima página" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => turn('next')} />

      {panelOpen && (
        <SidePanel
          active={panelTab}
          onActive={setPanelTab}
          onClose={() => setPanelOpen(false)}
          tabs={[
            { id: 'toc', label: 'Índice', content: <TocList items={toc} onSelect={goToToc} /> },
            {
              id: 'search',
              label: 'Busca',
              content: (
                <SearchPanel
                  state={searchState}
                  onSearch={search}
                  onSelect={goToSearchResult}
                  chapterFor={(href) => chapterForHref(toc, href)}
                  noText={fixedLayout}
                />
              )
            },
            {
              id: 'highlights',
              label: 'Destaques',
              content: <HighlightsList items={highlightRows} onSelect={goToCfi} onRemove={removeHighlight} />
            },
            {
              id: 'bookmarks',
              label: 'Marcadores',
              content: <BookmarksList items={sortBookmarks(bookmarks)} onSelect={goToCfi} onRemove={removeBookmark} />
            }
          ]}
        />
      )}

      {!ready && !error && <div className="reader-status">Abrindo…</div>}
      {error && (
        <div className="reader-status error">
          <p>{error}</p>
          <button onClick={close}>Voltar para a biblioteca</button>
        </div>
      )}
    </div>
  )
}
