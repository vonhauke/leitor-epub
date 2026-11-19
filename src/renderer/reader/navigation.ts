export type PageAction = 'prev' | 'next'

export function keyAction(key: string): PageAction | null {
  switch (key) {
    case 'ArrowLeft':
    case 'PageUp':
      return 'prev'
    case 'ArrowRight':
    case 'PageDown':
    case ' ':
      return 'next'
    default:
      return null
  }
}
