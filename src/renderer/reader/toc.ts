export interface TocEntry {
  id: string
  href: string
  label: string
  subitems?: TocEntry[]
}

const stripFragment = (href: string) => href.split('#')[0]

function samePath(a: string, b: string): boolean {
  const x = stripFragment(a)
  const y = stripFragment(b)
  return x === y || x.endsWith('/' + y) || y.endsWith('/' + x)
}

/** Nome do capítulo ao qual a seção `href` pertence ('' se não estiver no índice). */
export function chapterForHref(entries: TocEntry[], href: string): string {
  for (const entry of entries) {
    if (samePath(entry.href, href)) return entry.label
    const inner = chapterForHref(entry.subitems ?? [], href)
    if (inner) return inner
  }
  return ''
}

interface RawNavItem {
  id: string
  href: string
  label: string
  subitems?: RawNavItem[]
}

/** Converte o índice do epub.js: apara rótulos e descarta itens sem link ou sem texto. */
export function toTocEntries(items: RawNavItem[]): TocEntry[] {
  return items.flatMap((item) => {
    const label = item.label?.trim()
    if (!item.href || !label) return []
    return [{ id: item.id, href: item.href, label, subitems: toTocEntries(item.subitems ?? []) }]
  })
}
