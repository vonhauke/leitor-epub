import { contextBridge, ipcRenderer, webUtils } from 'electron'
import type { Api } from '../shared/api'

const call = (channel: string, ...args: unknown[]) => ipcRenderer.invoke(channel, ...args)

const api: Api = {
  list: () => call('list'),
  add: (filePath) => call('add', filePath),
  remove: (bookId) => call('remove', bookId),
  readBook: async (bookId) => {
    const bytes: Uint8Array = await call('readBook', bookId)
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  },
  readCover: (bookId) => call('readCover', bookId),
  saveProgress: (bookId, p) => call('saveProgress', bookId, p),
  markOpened: (bookId) => call('markOpened', bookId),
  listHighlights: (bookId) => call('listHighlights', bookId),
  addHighlight: (h) => call('addHighlight', h),
  removeHighlight: (id) => call('removeHighlight', id),
  listBookmarks: (bookId) => call('listBookmarks', bookId),
  addBookmark: (b) => call('addBookmark', b),
  removeBookmark: (id) => call('removeBookmark', id),
  getSettings: () => call('getSettings'),
  setSettings: (s) => call('setSettings', s),
  pickFiles: () => call('pickFiles'),
  pathForFile: (file) => webUtils.getPathForFile(file)
}

contextBridge.exposeInMainWorld('api', api)
