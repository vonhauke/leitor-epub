import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { ThemeProvider } from '../theme/ThemeProvider'
import { LibraryScreen } from './LibraryScreen'
import type { Book } from '../../shared/types'

const book = (over: Partial<Book> = {}): Book => ({
  id: 'b1',
  title: 'Dom Casmurro',
  author: 'Machado de Assis',
  hasCover: false,
  addedAt: 1,
  lastOpenedAt: null,
  progress: 0,
  location: null,
  ...over
})

let books: Book[]
let api: Record<string, ReturnType<typeof vi.fn>>

beforeEach(() => {
  books = []
  api = {
    list: vi.fn(async () => books),
    add: vi.fn(async () => ({ status: 'added', book: book() })),
    remove: vi.fn(async () => undefined),
    readCover: vi.fn(async () => 'data:image/png;base64,AAAA'),
    pickFiles: vi.fn(async () => []),
    pathForFile: vi.fn((f: File) => `/livros/${f.name}`),
    getSettings: vi.fn(async () => ({ theme: 'white', fontSize: 100 })),
    setSettings: vi.fn(async (s) => ({ theme: 'white', fontSize: 100, ...s }))
  }
  ;(window as any).api = api
})

function setup(onOpen = vi.fn()) {
  render(
    <ThemeProvider>
      <LibraryScreen onOpen={onOpen} />
    </ThemeProvider>
  )
  return onOpen
}

const dropFiles = (files: File[]) =>
  fireEvent.drop(screen.getByTestId('library-root'), { dataTransfer: { files } })

describe('LibraryScreen', () => {
  it('mostra estado vazio com instrução sem livros', async () => {
    setup()
    expect(await screen.findByText('Arraste um arquivo .epub aqui ou clique em Adicionar')).toBeTruthy()
  })

  it('mostra título, autor e porcentagem de cada livro', async () => {
    books = [book({ progress: 0.42, hasCover: true })]
    setup()
    expect(await screen.findByText('Dom Casmurro')).toBeTruthy()
    expect(screen.getByText('Machado de Assis')).toBeTruthy()
    expect(screen.getByText('42%')).toBeTruthy()
  })

  it('livro sem capa mostra capa genérica com o título', async () => {
    books = [book({ hasCover: false })]
    setup()
    const generic = await screen.findByTestId('generic-cover')
    expect(generic.textContent).toContain('Dom Casmurro')
    expect(api.readCover).not.toHaveBeenCalled()
  })

  it('livro com capa mostra a imagem devolvida por readCover', async () => {
    books = [book({ hasCover: true })]
    setup()
    const img = (await screen.findByAltText('Capa de Dom Casmurro')) as HTMLImageElement
    expect(img.src).toBe('data:image/png;base64,AAAA')
  })

  it('pede cada capa uma única vez, mesmo com várias respostas chegando', async () => {
    books = ['a', 'b', 'c', 'd', 'e'].map((id) => book({ id, title: `Livro ${id}`, hasCover: true }))
    // no app real cada resposta do IPC chega numa tarefa separada (o React não agrupa as atualizações)
    api.readCover.mockImplementation(
      (id: string) => new Promise((resolve) => setTimeout(() => resolve(`data:image/png;base64,${id}`), 5 + id.charCodeAt(0) * 3))
    )
    setup()
    await waitFor(() => expect(screen.getAllByRole('img')).toHaveLength(5), { timeout: 3000 })
    await new Promise((r) => setTimeout(r, 50))
    expect(api.readCover).toHaveBeenCalledTimes(5)
  })

  it('soltar um arquivo .epub chama api.add com o caminho', async () => {
    setup()
    await screen.findByText(/Arraste um arquivo/)
    dropFiles([new File(['x'], 'livro.epub')])
    await waitFor(() => expect(api.add).toHaveBeenCalledWith('/livros/livro.epub'))
  })

  it('arquivo que não é .epub é ignorado com aviso', async () => {
    setup()
    await screen.findByText(/Arraste um arquivo/)
    dropFiles([new File(['x'], 'foto.png')])
    expect(await screen.findByText('Só arquivos .epub são aceitos.')).toBeTruthy()
    expect(api.add).not.toHaveBeenCalled()
  })

  it('resultado duplicate mostra aviso "Este livro já está na biblioteca"', async () => {
    api.add.mockResolvedValue({ status: 'duplicate', book: book() })
    setup()
    await screen.findByText(/Arraste um arquivo/)
    dropFiles([new File(['x'], 'livro.epub')])
    expect(await screen.findByText('Este livro já está na biblioteca')).toBeTruthy()
  })

  it('erro de add mostra a mensagem em vez de travar', async () => {
    api.add.mockResolvedValue({ status: 'error', message: 'Este arquivo não é um EPUB válido.' })
    setup()
    await screen.findByText(/Arraste um arquivo/)
    dropFiles([new File(['x'], 'livro.epub')])
    expect(await screen.findByText('Este arquivo não é um EPUB válido.')).toBeTruthy()
  })

  it('o botão Adicionar abre o seletor e adiciona os arquivos escolhidos', async () => {
    api.pickFiles.mockResolvedValue(['/livros/a.epub', '/livros/b.epub'])
    setup()
    fireEvent.click(await screen.findByText('Adicionar'))
    await waitFor(() => expect(api.add).toHaveBeenCalledTimes(2))
  })

  it('remover pede confirmação e só chama api.remove depois de confirmar', async () => {
    books = [book()]
    setup()
    fireEvent.click(await screen.findByLabelText('Remover Dom Casmurro'))
    expect(api.remove).not.toHaveBeenCalled()
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByText('Cancelar'))
    expect(api.remove).not.toHaveBeenCalled()
    fireEvent.click(screen.getByLabelText('Remover Dom Casmurro'))
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Remover'))
    await waitFor(() => expect(api.remove).toHaveBeenCalledWith('b1'))
  })

  it('clicar na capa chama onOpen com o id do livro', async () => {
    books = [book()]
    const onOpen = setup()
    fireEvent.click(await screen.findByTestId('generic-cover'))
    expect(onOpen).toHaveBeenCalledWith('b1')
  })

  it('o seletor de tema troca o tema pelo nome', async () => {
    setup()
    fireEvent.click(await screen.findByText('Sépia'))
    await waitFor(() => expect(api.setSettings).toHaveBeenCalledWith({ theme: 'sepia' }))
  })
})
