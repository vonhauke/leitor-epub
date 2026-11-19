export type Theme = 'white' | 'sepia' | 'black'

export interface Book {
  id: string
  title: string
  author: string
  hasCover: boolean
  addedAt: number
  lastOpenedAt: number | null
  progress: number
  location: string | null
}

export interface Highlight {
  id: string
  bookId: string
  cfiRange: string
  text: string
  createdAt: number
}

export interface Bookmark {
  id: string
  bookId: string
  cfi: string
  chapter: string
  progress: number
  createdAt: number
}

export interface Settings {
  theme: Theme
  fontSize: number
}

export interface AppData {
  version: 1
  books: Book[]
  highlights: Highlight[]
  bookmarks: Bookmark[]
  settings: Settings
}
