import { formatFooter, type PageInfo } from './pages'

/** Rodapé de leitura. Enquanto o total de páginas não está pronto mostra só a porcentagem. */
export function PageFooter({ info, percent }: { info: PageInfo | null; percent: number }) {
  // aria-hidden: o "Falar tela" do macOS não deve ler o número da página no lugar do livro.
  return <div className="reader-footer" aria-hidden="true">{info ? formatFooter(info) : `${percent}%`}</div>
}
