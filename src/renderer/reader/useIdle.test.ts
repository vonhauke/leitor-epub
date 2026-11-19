import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useIdleVisible } from './useIdle'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useIdleVisible', () => {
  it('começa escondido', () => {
    const { result } = renderHook(() => useIdleVisible(2500))
    expect(result.current.visible).toBe(false)
  })

  it('poke mostra e esconde de novo depois do tempo parado', () => {
    const { result } = renderHook(() => useIdleVisible(2500))
    act(() => result.current.poke())
    expect(result.current.visible).toBe(true)
    act(() => vi.advanceTimersByTime(2499))
    expect(result.current.visible).toBe(true)
    act(() => vi.advanceTimersByTime(1))
    expect(result.current.visible).toBe(false)
  })

  it('um novo poke reinicia a contagem', () => {
    const { result } = renderHook(() => useIdleVisible(2500))
    act(() => result.current.poke())
    act(() => vi.advanceTimersByTime(2000))
    act(() => result.current.poke())
    act(() => vi.advanceTimersByTime(2000))
    expect(result.current.visible).toBe(true)
    act(() => vi.advanceTimersByTime(500))
    expect(result.current.visible).toBe(false)
  })

  it('hold mantém visível enquanto verdadeiro (ex.: menu aberto)', () => {
    const { result, rerender } = renderHook(({ hold }) => useIdleVisible(2500, hold), {
      initialProps: { hold: true }
    })
    act(() => result.current.poke())
    act(() => vi.advanceTimersByTime(10000))
    expect(result.current.visible).toBe(true)
    rerender({ hold: false })
    act(() => result.current.poke())
    act(() => vi.advanceTimersByTime(2500))
    expect(result.current.visible).toBe(false)
  })
})
