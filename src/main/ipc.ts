import { dialog, ipcMain } from 'electron'
import type { Library } from './library'
import type { UserData } from './userData'
import { coverDataUrl } from './coverUrl'
import type { AddResult } from '../shared/api'

export function registerIpc(library: Library, userData: UserData): void {
  const h = ipcMain.handle.bind(ipcMain)

  h('list', () => library.list())
  h('add', async (_e, filePath: string): Promise<AddResult> => {
    try {
      return await library.add(filePath)
    } catch (err) {
      return { status: 'error', message: err instanceof Error ? err.message : 'Erro ao adicionar o livro.' }
    }
  })
  h('remove', (_e, bookId: string) => library.remove(bookId))
  h('readBook', (_e, bookId: string) => library.readBook(bookId))
  h('readCover', (_e, bookId: string) => coverDataUrl(library.readCover(bookId)))
  h('saveProgress', (_e, bookId: string, p: { location: string; progress: number }) =>
    library.saveProgress(bookId, p)
  )
  h('markOpened', (_e, bookId: string) => library.markOpened(bookId))

  h('listHighlights', (_e, bookId: string) => userData.listHighlights(bookId))
  h('addHighlight', (_e, x) => userData.addHighlight(x))
  h('removeHighlight', (_e, id: string) => userData.removeHighlight(id))
  h('listBookmarks', (_e, bookId: string) => userData.listBookmarks(bookId))
  h('addBookmark', (_e, x) => userData.addBookmark(x))
  h('removeBookmark', (_e, id: string) => userData.removeBookmark(id))

  h('getSettings', () => userData.getSettings())
  h('setSettings', (_e, s) => userData.setSettings(s))

  h('pickFiles', async () => {
    const r = await dialog.showOpenDialog({
      title: 'Adicionar livros',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'EPUB', extensions: ['epub'] }]
    })
    return r.canceled ? [] : r.filePaths
  })
}
