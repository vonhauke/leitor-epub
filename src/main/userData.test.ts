import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { JsonStore } from './jsonStore'
import { UserData, defaultAppData } from './userData'
import { coverDataUrl } from './coverUrl'
import type { AppData } from '../shared/types'

let dir: string
let store: JsonStore<AppData>
let ud: UserData

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'userdata-'))
  store = new JsonStore<AppData>(path.join(dir, 'data.json'), defaultAppData())
  ud = new UserData(store)
})
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

describe('UserData', () => {
  it('addHighlight gera id e createdAt e listHighlights filtra por livro', () => {
    const h = ud.addHighlight({ bookId: 'a', cfiRange: 'epubcfi(/6/2)', text: 'trecho' })
    ud.addHighlight({ bookId: 'b', cfiRange: 'epubcfi(/6/4)', text: 'outro' })
    expect(h.id).toBeTruthy()
    expect(h.createdAt).toBeGreaterThan(0)
    expect(ud.listHighlights('a').map((x) => x.id)).toEqual([h.id])
  })

  it('removeHighlight remove só o destaque indicado', () => {
    const h1 = ud.addHighlight({ bookId: 'a', cfiRange: '1', text: 't' })
    const h2 = ud.addHighlight({ bookId: 'a', cfiRange: '2', text: 't' })
    ud.removeHighlight(h1.id)
    expect(ud.listHighlights('a').map((x) => x.id)).toEqual([h2.id])
  })

  it('addBookmark e removeBookmark funcionam e listBookmarks filtra por livro', () => {
    const m = ud.addBookmark({ bookId: 'a', cfi: 'x', chapter: 'Cap 1', progress: 0.1 })
    ud.addBookmark({ bookId: 'b', cfi: 'y', chapter: 'Cap 2', progress: 0.2 })
    expect(ud.listBookmarks('a').map((x) => x.id)).toEqual([m.id])
    ud.removeBookmark(m.id)
    expect(ud.listBookmarks('a')).toEqual([])
    expect(ud.listBookmarks('b')).toHaveLength(1)
  })

  it('getSettings devolve o padrão white e 100', () => {
    expect(ud.getSettings()).toEqual({ theme: 'white', fontSize: 100 })
  })

  it('setSettings mescla e persiste parcialmente', () => {
    ud.setSettings({ theme: 'sepia' })
    ud.setSettings({ fontSize: 120 })
    expect(new UserData(store).getSettings()).toEqual({ theme: 'sepia', fontSize: 120 })
  })
})

describe('coverDataUrl', () => {
  it('devolve null sem capa', () => {
    expect(coverDataUrl(null)).toBeNull()
  })

  it('detecta png, gif e usa jpeg como padrão', () => {
    expect(coverDataUrl(Buffer.from([0x89, 0x50, 0x4e, 0x47, 1]))).toMatch(/^data:image\/png;base64,/)
    expect(coverDataUrl(Buffer.from('GIF89a'))).toMatch(/^data:image\/gif;base64,/)
    expect(coverDataUrl(Buffer.from([0xff, 0xd8, 0xff]))).toMatch(/^data:image\/jpeg;base64,/)
  })
})
