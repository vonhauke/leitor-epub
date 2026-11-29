import { formatPagesLeft } from './chapter'
import { formatFooter, type PageInfo } from './pages'

/**
 * Rodapé de leitura. Enquanto o total de páginas não está pronto mostra só a porcentagem;
 * `pagesLeft` (páginas até o fim do capítulo) aparece quando já dá para calculá-lo, mesmo antes do total.
 */
export function PageFooter({
  info,
  percent,
  pagesLeft
}: {
  info: PageInfo | null
  percent: number
  pagesLeft?: number | null
}) {
  const base = info ? formatFooter(info) : `${percent}%`
  // aria-hidden: o "Falar tela" do macOS não deve ler o número da página no lugar do livro.
  return (
    <div className="reader-footer" aria-hidden="true">
      {pagesLeft != null ? `${base} · ${formatPagesLeft(pagesLeft)}` : base}
    </div>
  )
}
