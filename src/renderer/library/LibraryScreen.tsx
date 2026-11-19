import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react'
import type { Book } from '../../shared/types'
import { ThemeSwitcher } from '../theme/ThemeSwitcher'
import { BookCard } from './BookCard'
import './library.css'

export function LibraryScreen({ onOpen }: { onOpen(bookId: string): void }) {
  const [books, setBooks] = useState<Book[]>([])
  const [loaded, setLoaded] = useState(false)
  const [covers, setCovers] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<string | null>(null)
  const [toRemove, setToRemove] = useState<Book | null>(null)

  const refresh = useCallback(async () => {
    setBooks(await window.api.list())
    setLoaded(true)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  // Cada capa é pedida uma única vez; sem isso, cada resposta reexecutaria o efeito e repetiria
  // os pedidos das capas ainda pendentes (quadrático no número de livros).
  const requestedCovers = useRef(new Set<string>())

  useEffect(() => {
    for (const b of books) {
      if (b.hasCover && !requestedCovers.current.has(b.id)) {
        requestedCovers.current.add(b.id)
        window.api
          .readCover(b.id)
          .then((url) => {
            if (url) setCovers((c) => ({ ...c, [b.id]: url }))
          })
          .catch(() => requestedCovers.current.delete(b.id))
      }
    }
  }, [books])

  const addPaths = useCallback(
    async (paths: string[]) => {
      let message: string | null = null
      for (const p of paths) {
        const r = await window.api.add(p)
        if (r.status === 'duplicate') message = 'Este livro já está na biblioteca'
        else if (r.status === 'error') message = r.message
      }
      setNotice(message)
      await refresh()
    },
    [refresh]
  )

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
    const epubs = files.filter((f) => f.name.toLowerCase().endsWith('.epub'))
    if (epubs.length === 0) {
      setNotice('Só arquivos .epub são aceitos.')
      return
    }
    void addPaths(epubs.map((f) => window.api.pathForFile(f)))
  }

  const pick = async () => {
    const paths = await window.api.pickFiles()
    if (paths.length > 0) await addPaths(paths)
  }

  const confirmRemove = async () => {
    if (!toRemove) return
    await window.api.remove(toRemove.id)
    setToRemove(null)
    await refresh()
  }

  return (
    <div className="library" data-testid="library-root" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <header className="library-header">
        <h1>Biblioteca</h1>
        <div className="library-actions">
          <ThemeSwitcher />
          <button className="add-button" onClick={pick}>Adicionar</button>
        </div>
      </header>

      {notice && (
        <div className="notice" role="status">
          {notice}
          <button aria-label="Fechar aviso" onClick={() => setNotice(null)}>×</button>
        </div>
      )}

      {loaded && books.length === 0 ? (
        <p className="empty">Arraste um arquivo .epub aqui ou clique em Adicionar</p>
      ) : (
        <div className="grid">
          {books.map((b) => (
            <BookCard
              key={b.id}
              book={b}
              cover={covers[b.id]}
              onOpen={() => onOpen(b.id)}
              onRemove={() => setToRemove(b)}
            />
          ))}
        </div>
      )}

      {toRemove && (
        <div className="dialog-backdrop">
          <div className="dialog" role="dialog" aria-modal="true" aria-label="Remover livro">
            <h2>Remover este livro?</h2>
            <p>
              “{toRemove.title}” sai da biblioteca e seus destaques e marcadores são apagados. O arquivo
              original não é tocado.
            </p>
            <div className="dialog-buttons">
              <button onClick={() => setToRemove(null)}>Cancelar</button>
              <button className="danger" onClick={confirmRemove}>Remover</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
