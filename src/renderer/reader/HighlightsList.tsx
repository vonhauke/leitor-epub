interface Item {
  id: string
  cfiRange: string
  text: string
  chapter: string
}

interface Props {
  items: Item[]
  onSelect(cfiRange: string): void
  onRemove(id: string): void
}

export function HighlightsList({ items, onSelect, onRemove }: Props) {
  if (items.length === 0) return <p className="panel-empty">Nenhum destaque ainda.</p>
  return (
    <ul className="item-list">
      {items.map((h) => (
        <li key={h.id} className="list-row">
          <button className="list-main" onClick={() => onSelect(h.cfiRange)}>
            <span className="list-quote">{h.text}</span>
            {h.chapter && <span className="list-sub">{h.chapter}</span>}
          </button>
          <button className="list-remove" aria-label="Remover destaque" onClick={() => onRemove(h.id)}>
            ×
          </button>
        </li>
      ))}
    </ul>
  )
}
