import type { Book } from '../../shared/types'

interface Props {
  book: Book
  cover?: string
  onOpen(): void
  onRemove(): void
}

export function BookCard({ book, cover, onOpen, onRemove }: Props) {
  return (
    <div className="book-card">
      <button className="cover-button" onClick={onOpen}>
        {book.hasCover && cover ? (
          <img className="cover" src={cover} alt={`Capa de ${book.title}`} />
        ) : (
          <div className="cover generic" data-testid="generic-cover">
            <span>{book.title}</span>
          </div>
        )}
      </button>
      <div className="book-meta">
        <div className="book-text">
          <div className="book-title" title={book.title}>{book.title}</div>
          <div className="book-author">{book.author}</div>
        </div>
        <button className="remove-button" aria-label={`Remover ${book.title}`} onClick={onRemove}>
          ×
        </button>
      </div>
      <div className="book-progress">{Math.round(book.progress * 100)}%</div>
    </div>
  )
}
