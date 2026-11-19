import { useState } from 'react'
import { ThemeProvider } from './theme/ThemeProvider'
import { LibraryScreen } from './library/LibraryScreen'

type View = { name: 'library' } | { name: 'reader'; bookId: string }

export function App() {
  const [view, setView] = useState<View>({ name: 'library' })
  return (
    <ThemeProvider>
      {view.name === 'library' ? (
        <LibraryScreen onOpen={(bookId) => setView({ name: 'reader', bookId })} />
      ) : (
        <div style={{ padding: 40 }}>
          <button onClick={() => setView({ name: 'library' })}>‹ Biblioteca</button>
          <p>Leitor em construção.</p>
        </div>
      )}
    </ThemeProvider>
  )
}
