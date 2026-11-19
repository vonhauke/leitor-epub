import { createRoot } from 'react-dom/client'
import { App } from './App'
import { blockStrayDrops } from './blockStrayDrops'

blockStrayDrops()

createRoot(document.getElementById('root')!).render(<App />)
