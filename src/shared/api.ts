import type { Book, Bookmark, Highlight, Settings } from './types'

export type AddResult =
  | { status: 'added' | 'duplicate'; book: Book }
  | { status: 'error'; message: string }

export interface Api {
  list(): Promise<Book[]>
  add(filePath: string): Promise<AddResult>
  remove(bookId: string): Promise<void>
  readBook(bookId: string): Promise<ArrayBuffer>
  readCover(bookId: string): Promise<string | null>
  saveProgress(bookId: string, p: { location: string; progress: number }): Promise<void>
  markOpened(bookId: string): Promise<void>

  listHighlights(bookId: string): Promise<Highlight[]>
  addHighlight(h: Omit<Highlight, 'id' | 'createdAt'>): Promise<Highlight>
  removeHighlight(id: string): Promise<void>
  listBookmarks(bookId: string): Promise<Bookmark[]>
  addBookmark(b: Omit<Bookmark, 'id' | 'createdAt'>): Promise<Bookmark>
  removeBookmark(id: string): Promise<void>

  getSettings(): Promise<Settings>
  setSettings(s: Partial<Settings>): Promise<Settings>

  pickFiles(): Promise<string[]>
  pathForFile(file: File): string
}
