import { describe, expect, it } from 'vitest'
import { fold, searchSegments } from './search'

describe('fold', () => {
  it('tira acentos e maiúsculas e colapsa espaços, guardando o mapa para o texto original', () => {
    const { folded, map } = fold('Conspiração  ÓTIMA')
    expect(folded).toBe('conspiracao otima')
    expect(map.length).toBe(folded.length)
    expect(map[0]).toBe(0)
    expect(map[folded.indexOf('o ')]).toBe(10) // o último "o" de "Conspiração"
  })
})

describe('searchSegments', () => {
  const segs = ['Em 1998, a família de ', 'Calvi', ' mandou exumar o corpo. A FAMÍLIA voltou.']

  it('acha sem diferenciar maiúscula/acento e devolve todas as ocorrências', () => {
    const hits = searchSegments(segs, 'familia')
    expect(hits).toHaveLength(2)
    expect(hits[0].match).toBe('família')
    expect(hits[1].match).toBe('FAMÍLIA')
  })

  it('localiza o trecho e o deslocamento de cada achado', () => {
    const [hit] = searchSegments(segs, 'família')
    expect(hit).toMatchObject({ startSeg: 0, startOffset: 11, endSeg: 0, endOffset: 18 })
  })

  it('encontra frases que atravessam nós de texto (tags inline)', () => {
    const hits = searchSegments(segs, 'de calvi mandou')
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({ startSeg: 0, endSeg: 2 })
    expect(hits[0].match).toBe('de Calvi mandou')
  })

  it('trata espaços e quebras de linha repetidos como um só', () => {
    expect(searchSegments(['Santo\n   Graal'], 'santo graal')).toHaveLength(1)
  })

  it('traz contexto antes e depois, com reticências quando corta', () => {
    const [hit] = searchSegments(['a'.repeat(100) + ' alvo ' + 'b'.repeat(100)], 'alvo', 10)
    expect(hit.before.startsWith('…')).toBe(true)
    expect(hit.after.endsWith('…')).toBe(true)
    expect(hit.match).toBe('alvo')
  })

  it('consulta vazia ou só com espaços não encontra nada', () => {
    expect(searchSegments(segs, '')).toEqual([])
    expect(searchSegments(segs, '   ')).toEqual([])
  })
})
