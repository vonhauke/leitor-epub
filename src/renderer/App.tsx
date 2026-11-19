import { useState } from 'react'
import { ThemeProvider } from './theme/ThemeProvider'
import { LibraryScreen } from './library/LibraryScreen'
import { ReaderScreen } from './reader/ReaderScreen'

type View = { name: 'library' } | { name: 'reader'; bookId: string }

export function App() {
  const [view, setView] = useState<View>({ name: 'library' })
  return (
    <ThemeProvider>
      {view.name === 'library' ? (
        <LibraryScreen onOpen={(bookId) => setView({ name: 'reader', bookId })} />
      ) : (
        <ReaderScreen bookId={view.bookId} onClose={() => setView({ name: 'library' })} />
      )}
    </ThemeProvider>
  )
}
