import crypto from 'node:crypto'
import type { JsonStore } from './jsonStore'
import type { AppData, Bookmark, Highlight, Settings } from '../shared/types'

export const defaultAppData = (): AppData => ({
  version: 1,
  books: [],
  highlights: [],
  bookmarks: [],
  settings: { theme: 'white', fontSize: 100 }
})

export class UserData {
  constructor(private readonly store: JsonStore<AppData>) {}

  listHighlights(bookId: string): Highlight[] {
    return this.store.load().highlights.filter((h) => h.bookId === bookId)
  }

  addHighlight(h: Omit<Highlight, 'id' | 'createdAt'>): Highlight {
    const created: Highlight = { ...h, id: crypto.randomUUID(), createdAt: Date.now() }
    const data = this.store.load()
    data.highlights.push(created)
    this.store.save(data)
    return created
  }

  removeHighlight(id: string): void {
    const data = this.store.load()
    data.highlights = data.highlights.filter((h) => h.id !== id)
    this.store.save(data)
  }

  listBookmarks(bookId: string): Bookmark[] {
    return this.store.load().bookmarks.filter((m) => m.bookId === bookId)
  }

  addBookmark(b: Omit<Bookmark, 'id' | 'createdAt'>): Bookmark {
    const created: Bookmark = { ...b, id: crypto.randomUUID(), createdAt: Date.now() }
    const data = this.store.load()
    data.bookmarks.push(created)
    this.store.save(data)
    return created
  }

  removeBookmark(id: string): void {
    const data = this.store.load()
    data.bookmarks = data.bookmarks.filter((m) => m.id !== id)
    this.store.save(data)
  }

  getSettings(): Settings {
    return { ...defaultAppData().settings, ...this.store.load().settings }
  }

  setSettings(s: Partial<Settings>): Settings {
    const data = this.store.load()
    data.settings = { ...defaultAppData().settings, ...data.settings, ...s }
    this.store.save(data)
    return data.settings
  }
}
