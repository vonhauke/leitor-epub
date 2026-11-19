export interface TocEntry {
  id: string
  href: string
  label: string
  subitems?: TocEntry[]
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
