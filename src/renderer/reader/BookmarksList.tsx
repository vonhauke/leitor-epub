import type { Bookmark } from '../../shared/types'

interface Props {
  items: Bookmark[]
  onSelect(cfi: string): void
  onRemove(id: string): void
}

export function BookmarksList({ items, onSelect, onRemove }: Props) {
  if (items.length === 0) return <p className="panel-empty">Nenhum marcador ainda.</p>
  return (
    <ul className="item-list">
      {items.map((m) => {
        const title = m.chapter || 'Página marcada'
        return (
          <li key={m.id} className="list-row">
            <button className="list-main" onClick={() => onSelect(m.cfi)}>
              <span className="list-title">{title}</span>
              <span className="list-sub">{Math.round(m.progress * 100)}%</span>
            </button>
            <button className="list-remove" aria-label={`Remover marcador de ${title}`} onClick={() => onRemove(m.id)}>
              ×
            </button>
          </li>
        )
      })}
    </ul>
  )
}
