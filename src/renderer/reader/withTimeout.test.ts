import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { withTimeout } from './withTimeout'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('withTimeout', () => {
  it('devolve o valor quando a promessa resolve a tempo e não deixa timer pendente', async () => {
    const p = withTimeout(Promise.resolve('ok'), 1000, 'demorou')
    await expect(p).resolves.toBe('ok')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('rejeita com a mensagem quando a promessa não resolve no prazo', async () => {
    const p = withTimeout(new Promise<string>(() => {}), 1000, 'demorou demais')
    const assertion = expect(p).rejects.toThrow('demorou demais')
    await vi.advanceTimersByTimeAsync(1000)
    await assertion
  })

  it('repassa a rejeição original da promessa', async () => {
    const p = withTimeout(Promise.reject(new Error('falhou')), 1000, 'demorou')
    await expect(p).rejects.toThrow('falhou')
    expect(vi.getTimerCount()).toBe(0)
  })
})
