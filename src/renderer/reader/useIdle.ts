import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Visível só depois de `poke()` (ex.: mouse mexendo) e some após `delayMs` parado.
 * Enquanto `hold` for verdadeiro (ex.: menu aberto) não some.
 */
export function useIdleVisible(delayMs: number, hold = false): { visible: boolean; poke(): void } {
  const [visible, setVisible] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const holdRef = useRef(hold)
  holdRef.current = hold

  const schedule = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      if (!holdRef.current) setVisible(false)
    }, delayMs)
  }, [delayMs])

  const poke = useCallback(() => {
    setVisible(true)
    schedule()
  }, [schedule])

  useEffect(() => {
    if (!hold) schedule()
  }, [hold, schedule])

  useEffect(() => () => clearTimeout(timer.current), [])

  return { visible, poke }
}
