import JSZip from 'jszip'

export const COVER_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64'
)

export interface MakeEpubOptions {
  /** string = valor; null = omite o campo; undefined = valor padrão */
  title?: string | null
  author?: string | null
  cover?: boolean
  coverStyle?: 'property' | 'meta'
  toc?: boolean
  /** texto do capítulo; permite criar livros com conteúdo diferente */
  body?: string
}

export async function makeEpub(opts: MakeEpubOptions = {}): Promise<Buffer> {
  const title = opts.title === undefined ? 'Livro de Teste' : opts.title
  const author = opts.author === undefined ? 'Autor Teste' : opts.author
  const coverStyle = opts.coverStyle ?? 'property'
  const zip = new JSZip()
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' })
  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`
  )
  const meta = [
    title !== null ? `<dc:title>${title}</dc:title>` : '',
    author !== null ? `<dc:creator>${author}</dc:creator>` : '',
    `<dc:identifier id="id">urn:uuid:test</dc:identifier><dc:language>pt</dc:language>`,
    opts.cover && coverStyle === 'meta' ? '<meta name="cover" content="cover-img"/>' : ''
  ].join('')
  const coverItem = opts.cover
    ? `<item id="cover-img" href="cover.png" media-type="image/png"${coverStyle === 'property' ? ' properties="cover-image"' : ''}/>`
    : ''
  const navItem = opts.toc ? '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>' : ''
  zip.file(
    'OEBPS/content.opf',
    `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">${meta}</metadata><manifest><item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/>${coverItem}${navItem}</manifest><spine><itemref idref="c1"/></spine></package>`
  )
  zip.file(
    'OEBPS/c1.xhtml',
    `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>c1</title></head><body><p>${opts.body ?? 'Texto do capítulo um.'}</p></body></html>`
  )
  if (opts.cover) zip.file('OEBPS/cover.png', COVER_BYTES)
  if (opts.toc) {
    zip.file(
      'OEBPS/nav.xhtml',
      `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>nav</title></head><body><nav epub:type="toc"><ol><li><a href="c1.xhtml">Capítulo 1</a></li></ol></nav></body></html>`
    )
  }
  return zip.generateAsync({ type: 'nodebuffer' })
}
