import { describe, it, expect } from 'vitest'
import JSZip from 'jszip'
import { extractMeta } from './epubMeta'
import { makeEpub, COVER_BYTES } from './testing/makeEpub'

describe('extractMeta', () => {
  it('lê título e autor do OPF', async () => {
    const m = await extractMeta(await makeEpub({ title: 'Dom Casmurro', author: 'Machado de Assis' }))
    expect(m.title).toBe('Dom Casmurro')
    expect(m.author).toBe('Machado de Assis')
  })

  it('devolve a imagem da capa declarada via meta cover ou properties="cover-image"', async () => {
    for (const coverStyle of ['property', 'meta'] as const) {
      const m = await extractMeta(await makeEpub({ cover: true, coverStyle }))
      expect(m.cover?.equals(COVER_BYTES)).toBe(true)
    }
  })

  it('devolve cover null quando o livro não tem capa', async () => {
    expect((await extractMeta(await makeEpub({ cover: false }))).cover).toBeNull()
  })

  it('usa "Sem título" e "Autor desconhecido" quando faltam metadados', async () => {
    const m = await extractMeta(await makeEpub({ title: null, author: null }))
    expect(m.title).toBe('Sem título')
    expect(m.author).toBe('Autor desconhecido')
  })

  it('lança "EPUB inválido" para um buffer que não é zip', async () => {
    await expect(extractMeta(Buffer.from('isto não é um zip'))).rejects.toThrow('EPUB inválido')
  })

  it('lança "EPUB inválido" quando falta container.xml', async () => {
    const zip = await JSZip.loadAsync(await makeEpub())
    zip.remove('META-INF/container.xml')
    const broken = await zip.generateAsync({ type: 'nodebuffer' })
    await expect(extractMeta(broken)).rejects.toThrow('EPUB inválido')
  })
})
