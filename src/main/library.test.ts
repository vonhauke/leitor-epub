import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { JsonStore } from './jsonStore'
import { Library } from './library'
import { makeEpub } from './testing/makeEpub'
import type { AppData } from '../shared/types'

const emptyData = (): AppData => ({
  version: 1,
  books: [],
  highlights: [],
  bookmarks: [],
  settings: { theme: 'white', fontSize: 100 }
})

let dir: string
let store: JsonStore<AppData>
let lib: Library
let clock: number

async function writeEpub(name: string, opts = {}): Promise<string> {
  const p = path.join(dir, 'originals', name)
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, await makeEpub(opts))
  return p
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'library-'))
  store = new JsonStore<AppData>(path.join(dir, 'data.json'), emptyData())
  clock = 1000
  lib = new Library(path.join(dir, 'app'), store, () => clock++)
})
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

describe('Library', () => {
  it('add copia o livro e devolve status added com título e autor', async () => {
    const file = await writeEpub('a.epub', { title: 'Dom Casmurro', author: 'Machado' })
    const r = await lib.add(file)
    expect(r.status).toBe('added')
    expect(r.book.title).toBe('Dom Casmurro')
    expect(r.book.author).toBe('Machado')
    expect(fs.existsSync(path.join(dir, 'app', 'books', `${r.book.id}.epub`))).toBe(true)
    expect(lib.list()).toHaveLength(1)
  })

  it('add do mesmo conteúdo com outro nome devolve duplicate e não cria segundo registro', async () => {
    const first = await lib.add(await writeEpub('a.epub'))
    const copyPath = path.join(dir, 'originals', 'b.epub')
    fs.copyFileSync(path.join(dir, 'originals', 'a.epub'), copyPath)
    const second = await lib.add(copyPath)
    expect(second.status).toBe('duplicate')
    expect(second.book.id).toBe(first.book.id)
    expect(lib.list()).toHaveLength(1)
  })

  it('add de arquivo que não é epub lança erro e não grava nada em books/ nem em data', async () => {
    const bad = path.join(dir, 'originals', 'ruim.epub')
    fs.mkdirSync(path.dirname(bad), { recursive: true })
    fs.writeFileSync(bad, 'isto não é um zip')
    await expect(lib.add(bad)).rejects.toThrow('Este arquivo não é um EPUB válido.')
    const booksDir = path.join(dir, 'app', 'books')
    expect(fs.existsSync(booksDir) ? fs.readdirSync(booksDir) : []).toEqual([])
    expect(lib.list()).toEqual([])
  })

  it('add não altera nem apaga o arquivo original', async () => {
    const file = await writeEpub('a.epub')
    const before = fs.readFileSync(file)
    await lib.add(file)
    expect(fs.readFileSync(file).equals(before)).toBe(true)
  })

  it('add de livro sem capa guarda hasCover false', async () => {
    const r = await lib.add(await writeEpub('a.epub', { cover: false }))
    expect(r.book.hasCover).toBe(false)
    expect(lib.readCover(r.book.id)).toBeNull()
  })

  it('add de livro com capa guarda hasCover true e readCover devolve os bytes', async () => {
    const r = await lib.add(await writeEpub('a.epub', { cover: true }))
    expect(r.book.hasCover).toBe(true)
    expect(lib.readCover(r.book.id)).not.toBeNull()
  })

  it('remove apaga cópia, capa, destaques e marcadores do livro e mantém os de outros livros', async () => {
    const a = await lib.add(await writeEpub('a.epub', { cover: true, body: 'livro A' }))
    const b = await lib.add(await writeEpub('b.epub', { body: 'livro B' }))
    const data = store.load()
    data.highlights.push(
      { id: 'h1', bookId: a.book.id, cfiRange: 'x', text: 't', createdAt: 1 },
      { id: 'h2', bookId: b.book.id, cfiRange: 'y', text: 't', createdAt: 1 }
    )
    data.bookmarks.push(
      { id: 'm1', bookId: a.book.id, cfi: 'x', chapter: 'c', progress: 0.1, createdAt: 1 },
      { id: 'm2', bookId: b.book.id, cfi: 'y', chapter: 'c', progress: 0.1, createdAt: 1 }
    )
    store.save(data)

    lib.remove(a.book.id)

    expect(fs.existsSync(path.join(dir, 'app', 'books', `${a.book.id}.epub`))).toBe(false)
    expect(lib.readCover(a.book.id)).toBeNull()
    const after = store.load()
    expect(after.books.map((x) => x.id)).toEqual([b.book.id])
    expect(after.highlights.map((x) => x.id)).toEqual(['h2'])
    expect(after.bookmarks.map((x) => x.id)).toEqual(['m2'])
    expect(fs.existsSync(path.join(dir, 'app', 'books', `${b.book.id}.epub`))).toBe(true)
  })

  it('list ordena por lastOpenedAt desc e põe nunca abertos depois por addedAt desc', async () => {
    const a = await lib.add(await writeEpub('a.epub', { body: 'A' }))
    const b = await lib.add(await writeEpub('b.epub', { body: 'B' }))
    const c = await lib.add(await writeEpub('c.epub', { body: 'C' }))
    const d = await lib.add(await writeEpub('d.epub', { body: 'D' }))
    lib.markOpened(a.book.id)
    lib.markOpened(c.book.id)
    expect(lib.list().map((x) => x.id)).toEqual([c.book.id, a.book.id, d.book.id, b.book.id])
  })

  it('saveProgress persiste location e progress e atualiza lastOpenedAt', async () => {
    const r = await lib.add(await writeEpub('a.epub'))
    expect(r.book.lastOpenedAt).toBeNull()
    lib.saveProgress(r.book.id, { location: 'epubcfi(/6/2)', progress: 0.42 })
    const book = lib.list()[0]
    expect(book.location).toBe('epubcfi(/6/2)')
    expect(book.progress).toBe(0.42)
    expect(book.lastOpenedAt).not.toBeNull()
  })

  it('readBook devolve os bytes da cópia guardada', async () => {
    const file = await writeEpub('a.epub')
    const r = await lib.add(file)
    expect(lib.readBook(r.book.id).equals(fs.readFileSync(file))).toBe(true)
  })
})
