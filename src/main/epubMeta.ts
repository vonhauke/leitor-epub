import path from 'node:path'
import JSZip from 'jszip'
import { XMLParser } from 'fast-xml-parser'

export interface EpubMeta {
  title: string
  author: string
  cover: Buffer | null
}

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_', removeNSPrefix: true })

const asArray = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v])

function text(v: unknown): string | null {
  const first = asArray(v as unknown)[0] as unknown
  const raw = typeof first === 'object' && first !== null ? (first as Record<string, unknown>)['#text'] : first
  const s = raw === undefined || raw === null ? '' : String(raw).trim()
  return s || null
}

export async function extractMeta(buffer: Buffer): Promise<EpubMeta> {
  try {
    const zip = await JSZip.loadAsync(buffer)
    const container = zip.file('META-INF/container.xml')
    if (!container) throw new Error('sem container.xml')
    const containerXml = parser.parse(await container.async('string'))
    const opfPath: string | undefined = asArray(containerXml.container?.rootfiles?.rootfile)[0]?.['@_full-path']
    const opfFile = opfPath ? zip.file(opfPath) : null
    if (!opfPath || !opfFile) throw new Error('sem OPF')
    const pkg = parser.parse(await opfFile.async('string')).package
    if (!pkg) throw new Error('OPF vazio')

    const metadata = pkg.metadata ?? {}
    const items = asArray<Record<string, string>>(pkg.manifest?.item)
    const coverMetaId = asArray<Record<string, string>>(metadata.meta).find((m) => m['@_name'] === 'cover')?.['@_content']
    const coverItem =
      items.find((i) => (i['@_properties'] ?? '').split(/\s+/).includes('cover-image')) ??
      items.find((i) => coverMetaId !== undefined && i['@_id'] === coverMetaId)

    let cover: Buffer | null = null
    if (coverItem?.['@_href']) {
      const coverPath = path.posix.join(path.posix.dirname(opfPath), decodeURIComponent(coverItem['@_href']))
      const coverFile = zip.file(coverPath)
      if (coverFile) cover = await coverFile.async('nodebuffer')
    }

    return {
      title: text(metadata.title) ?? 'Sem título',
      author: text(metadata.creator) ?? 'Autor desconhecido',
      cover
    }
  } catch {
    throw new Error('EPUB inválido')
  }
}
