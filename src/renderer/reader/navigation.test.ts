import { describe, it, expect } from 'vitest'
import { keyAction } from './navigation'

describe('keyAction', () => {
  it('seta esquerda e PageUp voltam a página', () => {
    expect(keyAction('ArrowLeft')).toBe('prev')
    expect(keyAction('PageUp')).toBe('prev')
  })

  it('seta direita, PageDown e espaço avançam a página', () => {
    expect(keyAction('ArrowRight')).toBe('next')
    expect(keyAction('PageDown')).toBe('next')
    expect(keyAction(' ')).toBe('next')
  })

  it('outras teclas não fazem nada', () => {
    expect(keyAction('a')).toBeNull()
    expect(keyAction('Enter')).toBeNull()
  })
})
