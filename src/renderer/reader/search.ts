/** Letra sem acento e em minúscula; ignora marcas combinantes (ex.: "ç" → "c"). */
function foldChar(ch: string): string {
  const code = ch.charCodeAt(0)
  if (code < 128) return ch.toLowerCase()
  return ch.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

const isSpace = (ch: string) => /\s/.test(ch)

/**
 * Texto sem acento/maiúscula e com espaços seguidos colapsados num só. `map[i]` é a posição, no
 * texto original, do caractere `i` do resultado (para voltar do achado ao texto de verdade).
 */
export function fold(text: string): { folded: string; map: number[] } {
  let folded = ''
  const map: number[] = []
  let lastWasSpace = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (isSpace(ch)) {
      if (!lastWasSpace) {
        folded += ' '
        map.push(i)
      }
      lastWasSpace = true
      continue
    }
    lastWasSpace = false
    for (const f of foldChar(ch)) {
      folded += f
      map.push(i)
    }
  }
  return { folded, map }
}

export interface Hit {
  startSeg: number
  startOffset: number
  endSeg: number
  endOffset: number
  before: string
  match: string
  after: string
}

const squeeze = (s: string) => s.replace(/\s+/g, ' ')

/** Índice do trecho que contém a posição `pos` do texto concatenado. */
function segmentOf(starts: number[], pos: number): number {
  let lo = 0
  let hi = starts.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (starts[mid] <= pos) lo = mid
    else hi = mid - 1
  }
  return lo
}

/**
 * Procura `query` nos trechos de texto (um por nó de texto do capítulo), como se fossem um texto
 * só: assim a frase é encontrada mesmo quando atravessa tags como <i> ou <span>. Ignora
 * maiúsculas, acentos e espaços repetidos. Devolve posições (trecho + deslocamento) e o contexto.
 */
export function searchSegments(segments: string[], query: string, radius = 45): Hit[] {
  const needle = fold(query.trim()).folded
  if (!needle) return []
  const starts: number[] = []
  let full = ''
  for (const s of segments) {
    starts.push(full.length)
    full += s
  }
  const { folded, map } = fold(full)
  const hits: Hit[] = []
  let from = 0
  for (;;) {
    const at = folded.indexOf(needle, from)
    if (at === -1) break
    const origStart = map[at]
    const origEnd = map[at + needle.length - 1] + 1
    const startSeg = segmentOf(starts, origStart)
    const endSeg = segmentOf(starts, origEnd - 1)
    const lead = origStart - radius > 0
    const tail = origEnd + radius < full.length
    hits.push({
      startSeg,
      startOffset: origStart - starts[startSeg],
      endSeg,
      endOffset: origEnd - starts[endSeg],
      before: (lead ? '…' : '') + squeeze(full.slice(Math.max(0, origStart - radius), origStart)).trimStart(),
      match: squeeze(full.slice(origStart, origEnd)),
      after: squeeze(full.slice(origEnd, origEnd + radius)).trimEnd() + (tail ? '…' : '')
    })
    from = at + needle.length
  }
  return hits
}
