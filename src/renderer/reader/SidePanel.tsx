import { useEffect, type ReactNode } from 'react'

export interface PanelTab {
  id: string
  label: string
  content: ReactNode
}

interface Props {
  tabs: PanelTab[]
  active: string
  onActive(id: string): void
  onClose(): void
}

/** Painel que abre por cima do texto. Fecha com Esc ou clicando fora. */
export function SidePanel({ tabs, active, onActive, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const current = tabs.find((t) => t.id === active) ?? tabs[0]

  return (
    <div className="panel-backdrop" data-testid="panel-backdrop" onClick={onClose}>
      <aside className="panel" role="dialog" aria-label="Painel do livro" onClick={(e) => e.stopPropagation()}>
        <div className="panel-tabs" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={t.id === current.id}
              className={t.id === current.id ? 'active' : ''}
              onClick={() => onActive(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="panel-body">{current.content}</div>
      </aside>
    </div>
  )
}
