import { useEffect, useState } from 'react'
import type { Book as EpubBook } from 'epubjs'

export const CHARS_PER_LOCATION = 1000

/**
 * Gera em segundo plano as "posições" do livro (uma a cada ~1000 caracteres), usadas para a
 * porcentagem lida e para estimar o total de páginas. `charsTotal` é null até terminar.
 */
export function useLocations(epub: EpubBook | null): { charsTotal: number | null } {
  const [charsTotal, setCharsTotal] = useState<number | null>(null)

  useEffect(() => {
    if (!epub) return
    let cancelled = false
    setCharsTotal(null)
    epub.locations
      .generate(CHARS_PER_LOCATION)
      .then(() => {
        if (!cancelled) setCharsTotal(epub.locations.length() * CHARS_PER_LOCATION)
      })
      .catch(() => {
        // o livro foi fechado durante o cálculo ou tem seções ilegíveis: fica só a porcentagem
      })
    return () => {
      cancelled = true
    }
  }, [epub])

  return { charsTotal }
}
