import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Settings, Theme } from '../../shared/types'
import { clampFontSize, themeVars } from './themes'
import './theme.css'

interface SettingsContext {
  settings: Settings
  setTheme(t: Theme): void
  setFontSize(n: number): void
}

const DEFAULTS: Settings = { theme: 'white', fontSize: 100 }
const Ctx = createContext<SettingsContext | null>(null)

function applyTheme(theme: Theme): void {
  for (const [k, v] of Object.entries(themeVars(theme))) document.documentElement.style.setProperty(k, v)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS)

  useEffect(() => {
    applyTheme(DEFAULTS.theme)
    window.api.getSettings().then(setSettings)
  }, [])

  useEffect(() => applyTheme(settings.theme), [settings.theme])

  const setTheme = useCallback((theme: Theme) => {
    setSettings((s) => ({ ...s, theme }))
    void window.api.setSettings({ theme })
  }, [])

  const setFontSize = useCallback((n: number) => {
    const fontSize = clampFontSize(n)
    setSettings((s) => ({ ...s, fontSize }))
    void window.api.setSettings({ fontSize })
  }, [])

  const value = useMemo(() => ({ settings, setTheme, setFontSize }), [settings, setTheme, setFontSize])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSettings(): SettingsContext {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useSettings precisa estar dentro de ThemeProvider')
  return ctx
}
