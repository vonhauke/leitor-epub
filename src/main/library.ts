import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { JsonStore } from './jsonStore'
import { extractMeta } from './epubMeta'
import type { AppData, Book } from '../shared/types'

export class Library {
  private readonly booksDir: string
  private readonly coversDir: string

  constructor(
    dataDir: string,
    private readonly store: JsonStore<AppData>,
    private readonly now: () => number = Date.now
  ) {
    this.booksDir = path.join(dataDir, 'books')
    this.coversDir = path.join(dataDir, 'covers')
  }

  list(): Book[] {
    return [...this.store.load().books].sort((a, b) => {
      if (a.lastOpenedAt !== null && b.lastOpenedAt !== null) return b.lastOpenedAt - a.lastOpenedAt
      if (a.lastOpenedAt !== null) return -1
      if (b.lastOpenedAt !== null) return 1
      return b.addedAt - a.addedAt
    })
  }

  async add(filePath: string): Promise<{ status: 'added' | 'duplicate'; book: Book }> {
    let bytes: Buffer
    try {
      bytes = await fs.promises.readFile(filePath)
    } catch {
      throw new Error('Não foi possível ler o arquivo.')
    }
    const id = crypto.createHash('sha256').update(bytes).digest('hex')
    const existing = this.store.load().books.find((b) => b.id === id)
    if (existing) return { status: 'duplicate', book: existing }

    let meta
    try {
      meta = await extractMeta(bytes)
    } catch {
      throw new Error('Este arquivo não é um EPUB válido.')
    }

    fs.mkdirSync(this.booksDir, { recursive: true })
    fs.writeFileSync(this.bookPath(id), bytes)
    if (meta.cover) {
      fs.mkdirSync(this.coversDir, { recursive: true })
      fs.writeFileSync(this.coverPath(id), meta.cover)
    }

    const book: Book = {
      id,
      title: meta.title,
      author: meta.author,
      hasCover: meta.cover !== null,
      addedAt: this.now(),
      lastOpenedAt: null,
      progress: 0,
      location: null
    }
    const data = this.store.load()
    data.books.push(book)
    this.store.save(data)
    return { status: 'added', book }
  }

  remove(bookId: string): void {
    fs.rmSync(this.bookPath(bookId), { force: true })
    fs.rmSync(this.coverPath(bookId), { force: true })
    const data = this.store.load()
    data.books = data.books.filter((b) => b.id !== bookId)
    data.highlights = data.highlights.filter((h) => h.bookId !== bookId)
    data.bookmarks = data.bookmarks.filter((m) => m.bookId !== bookId)
    this.store.save(data)
  }

  readBook(bookId: string): Buffer {
    return fs.readFileSync(this.bookPath(bookId))
  }

  readCover(bookId: string): Buffer | null {
    try {
      return fs.readFileSync(this.coverPath(bookId))
    } catch {
      return null
    }
  }

  saveProgress(bookId: string, p: { location: string; progress: number }): void {
    this.update(bookId, (b) => {
      b.location = p.location
      b.progress = p.progress
      b.lastOpenedAt = this.now()
    })
  }

  markOpened(bookId: string): void {
    this.update(bookId, (b) => {
      b.lastOpenedAt = this.now()
    })
  }

  private update(bookId: string, change: (b: Book) => void): void {
    const data = this.store.load()
    const book = data.books.find((b) => b.id === bookId)
    if (!book) return
    change(book)
    this.store.save(data)
  }

  private bookPath(id: string): string {
    return path.join(this.booksDir, `${id}.epub`)
  }

  private coverPath(id: string): string {
    return path.join(this.coversDir, `${id}.jpg`)
  }
}
