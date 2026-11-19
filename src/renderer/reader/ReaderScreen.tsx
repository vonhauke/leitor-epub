import { useCallback, useEffect, useRef, useState } from 'react'
import { clampFontSize, FONT_STEP, themes } from '../theme/themes'
import { useSettings } from '../theme/ThemeProvider'
import { ThemeSwitcher } from '../theme/ThemeSwitcher'
import { keyAction, type PageAction } from './navigation'
import { useIdleVisible } from './useIdle'
import { useRendition } from './useRendition'
import { useLocations } from './useLocations'
import { locationProgress, usePageInfo } from './usePageInfo'
import { PageFooter } from './PageFooter'
import { SidePanel } from './SidePanel'
import { TocList } from './TocList'
import { toTocEntries, type TocEntry } from './toc'
import './reader.css'

const SAVE_DEBOUNCE_MS = 500
const CONTROLS_IDLE_MS = 2500
const REFLOW_SETTLE_MS = 700

export function ReaderScreen({ bookId, onClose }: { bookId: string; onClose(): void }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const { epub, rendition, record, ready, error } = useRendition(bookId, stageRef)
  const { settings, setFontSize } = useSettings()
  const [menuOpen, setMenuOpen] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const [panelTab, setPanelTab] = useState('toc')
  const [toc, setToc] = useState<TocEntry[]>([])
  const { visible, poke } = useIdleVisible(CONTROLS_IDLE_MS, menuOpen)
  const { charsTotal } = useLocations(epub)
  const { info, percent } = usePageInfo(epub, rendition, charsTotal, settings.fontSize)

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

  // Tipografia padrão (o CSS do próprio livro continua valendo por cima).
  useEffect(() => {
    rendition?.themes.default({
      body: { 'line-height': '1.55', 'font-family': 'Georgia, "Iowan Old Style", "Times New Roman", serif' }
    })
  }, [rendition])

  // Cores do tema.
  useEffect(() => {
    if (!rendition) return
    rendition.themes.override('color', themes[settings.theme].text, true)
    rendition.themes.override('background', 'transparent', true)
  }, [rendition, settings.theme])

  // Ponto de ancoragem: último trecho que o leitor realmente alcançou lendo. Mudar a fonte
  // reflui o texto; reposicionar sempre a partir da página atual faria o texto "andar para trás"
  // a cada passo, então reposicionamos a partir da âncora.
  const anchor = useRef<string | null>(null)
  const ignoreRelocateUntil = useRef(0)

  useEffect(() => {
    if (!rendition) return
    const current: string | undefined = (rendition.currentLocation() as any)?.start?.cfi
    const cfi = anchor.current ?? current
    ignoreRelocateUntil.current = Date.now() + REFLOW_SETTLE_MS
    rendition.themes.fontSize(`${settings.fontSize}%`)
    if (cfi) void rendition.display(cfi)
  }, [rendition, settings.fontSize])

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
    const onKey = (e: { key: string; preventDefault(): void }) => {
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
  }, [rendition, turn, poke])

  const close = () => {
    flush()
    onClose()
  }

  return (
    <div className="reader" onMouseMove={poke}>
      <div className={`reader-top ${visible ? 'visible' : ''}`}>
        <button className="reader-back" onClick={close}>‹ Biblioteca</button>
        <div className="reader-title">{record?.title}</div>
        <div className="reader-tools">
          <button aria-label="Índice, destaques e marcadores" onClick={() => setPanelOpen(true)}>☰</button>
          <button aria-label="Aparência e tamanho da fonte" onClick={() => setMenuOpen((o) => !o)}>Aa</button>
          {menuOpen && (
            <div className="reader-menu" role="menu">
              <div className="font-row">
                <button aria-label="Diminuir fonte" disabled={settings.fontSize <= 70} onClick={() => setFontSize(clampFontSize(settings.fontSize - FONT_STEP))}>A−</button>
                <span>{settings.fontSize}%</span>
                <button aria-label="Aumentar fonte" disabled={settings.fontSize >= 200} onClick={() => setFontSize(clampFontSize(settings.fontSize + FONT_STEP))}>A+</button>
              </div>
              <ThemeSwitcher />
            </div>
          )}
        </div>
      </div>

      <div className="reader-stage" ref={stageRef} />
      {ready && <PageFooter info={info} percent={percent} />}
      <button className="edge edge-left" aria-label="Página anterior" onClick={() => turn('prev')} />
      <button className="edge edge-right" aria-label="Próxima página" onClick={() => turn('next')} />

      {panelOpen && (
        <SidePanel
          active={panelTab}
          onActive={setPanelTab}
          onClose={() => setPanelOpen(false)}
          tabs={[
            { id: 'toc', label: 'Índice', content: <TocList items={toc} onSelect={goToToc} /> },
            { id: 'highlights', label: 'Destaques', content: <p className="panel-empty">Nenhum destaque ainda.</p> },
            { id: 'bookmarks', label: 'Marcadores', content: <p className="panel-empty">Nenhum marcador ainda.</p> }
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
