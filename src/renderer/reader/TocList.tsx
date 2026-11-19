import type { TocEntry } from './toc'

interface Props {
  items: TocEntry[]
  onSelect(href: string): void
}

function Level({ items, depth, onSelect }: Props & { depth: number }) {
  return (
    <ul className="toc-level">
      {items.map((item) => (
        <li key={item.id}>
          <button
            className="toc-item"
            data-depth={depth}
            style={{ paddingLeft: 12 + depth * 16 }}
            onClick={() => onSelect(item.href)}
          >
            {item.label}
          </button>
          {item.subitems && item.subitems.length > 0 && (
            <Level items={item.subitems} depth={depth + 1} onSelect={onSelect} />
          )}
        </li>
      ))}
    </ul>
  )
}

export function TocList({ items, onSelect }: Props) {
  if (items.length === 0) return <p className="panel-empty">Sem índice</p>
  return <Level items={items} depth={0} onSelect={onSelect} />
}
