import { useState, type FormEvent } from 'react'
import { MIN_QUERY_LENGTH, MAX_RESULTS, type SearchResult } from './bookSearch'
import type { SearchState } from './useBookSearch'

interface Props {
  state: SearchState
  onSearch(query: string): void
  onSelect(result: SearchResult): void
  /** Nome do capítulo (do índice) a que pertence o arquivo `href`. */
  chapterFor(href: string): string
  /** Livro feito de imagens: não há texto para procurar. */
  noText?: boolean
}

export function SearchPanel({ state, onSearch, onSelect, chapterFor, noText }: Props) {
  const [text, setText] = useState(state.query)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSearch(text)
  }

  const { status, results, progress } = state
  let lastChapter: string | null = null

  return (
    <div className="search">
      <form className="search-form" onSubmit={submit} role="search">
        <input
          type="search"
          autoFocus
          value={text}
          placeholder="Buscar no livro"
          aria-label="Buscar no livro"
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit">Buscar</button>
      </form>

      {status === 'idle' && (
        <p className="panel-empty">
          {text.trim().length > 0 && text.trim().length < MIN_QUERY_LENGTH
            ? `Digite pelo menos ${MIN_QUERY_LENGTH} letras.`
            : 'Digite uma palavra ou frase e aperte Enter. Maiúsculas e acentos são ignorados.'}
        </p>
      )}

      {status === 'searching' && (
        <p className="panel-empty" role="status">
          Buscando… {progress.done} de {progress.total} partes do livro
          {results.length > 0 ? ` · ${results.length} resultado${results.length === 1 ? '' : 's'}` : ''}
        </p>
      )}

      {status === 'done' && results.length === 0 && (
        <p className="panel-empty">
          {noText
            ? 'As páginas deste livro são imagens: não há texto para buscar.'
            : `Nenhum resultado para “${state.query.trim()}”.`}
        </p>
      )}

      {status === 'done' && results.length > 0 && (
        <p className="search-count" role="status">
          {state.truncated
            ? `Mais de ${MAX_RESULTS} resultados; mostrando os primeiros ${MAX_RESULTS}.`
            : `${results.length} resultado${results.length === 1 ? '' : 's'}`}
        </p>
      )}

      {results.length > 0 && (
        <ul className="item-list">
          {results.map((r) => {
            const chapter = chapterFor(r.href)
            const heading = chapter !== lastChapter ? chapter : null
            lastChapter = chapter
            return (
              <li key={r.id}>
                {heading ? <div className="search-chapter">{heading}</div> : null}
                <button className="list-main search-hit" onClick={() => onSelect(r)}>
                  <span className="list-quote">
                    {r.before}
                    <mark>{r.match}</mark>
                    {r.after}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
