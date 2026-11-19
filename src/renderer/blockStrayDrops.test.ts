import { describe, it, expect } from 'vitest'
import { blockStrayDrops } from './blockStrayDrops'

const fire = (type: string) => {
  const e = new Event(type, { bubbles: true, cancelable: true })
  document.body.dispatchEvent(e)
  return e.defaultPrevented
}

describe('blockStrayDrops', () => {
  it('impede o navegador de abrir o arquivo solto em qualquer ponto da janela', () => {
    const stop = blockStrayDrops()
    expect(fire('dragover')).toBe(true)
    expect(fire('drop')).toBe(true)
    stop()
  })

  it('depois de desfeito, volta ao comportamento normal', () => {
    blockStrayDrops()()
    expect(fire('drop')).toBe(false)
  })
})
