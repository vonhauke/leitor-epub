import type { Theme } from '../../shared/types'
import { themeLabels } from './themes'
import { useSettings } from './ThemeProvider'

const order: Theme[] = ['white', 'sepia', 'black']

export function ThemeSwitcher() {
  const { settings, setTheme } = useSettings()
  return (
    <div className="theme-switcher" role="group" aria-label="Tema">
      {order.map((t) => (
        <button
          key={t}
          className={t === settings.theme ? 'active' : ''}
          aria-pressed={t === settings.theme}
          onClick={() => setTheme(t)}
        >
          {themeLabels[t]}
        </button>
      ))}
    </div>
  )
}
