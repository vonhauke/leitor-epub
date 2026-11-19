/**
 * Por padrão, soltar um arquivo na janela faz o Chromium navegar para ele e o app some.
 * Só a biblioteca trata `drop` (adicionar livro); no resto da janela o gesto não faz nada.
 */
export function blockStrayDrops(target: Document = document): () => void {
  const prevent = (e: Event) => e.preventDefault()
  target.addEventListener('dragover', prevent)
  target.addEventListener('drop', prevent)
  return () => {
    target.removeEventListener('dragover', prevent)
    target.removeEventListener('drop', prevent)
  }
}
