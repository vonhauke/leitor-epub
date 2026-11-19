import { formatFooter, type PageInfo } from './pages'

/** Rodapé de leitura. Enquanto o total de páginas não está pronto mostra só a porcentagem. */
export function PageFooter({ info, percent }: { info: PageInfo | null; percent: number }) {
  return <div className="reader-footer">{info ? formatFooter(info) : `${percent}%`}</div>
}
