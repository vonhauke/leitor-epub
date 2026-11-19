import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import { ThemeProvider, useSettings } from './ThemeProvider'

const setSettings = vi.fn(async (s) => ({ theme: 'white', fontSize: 100, ...s }))

beforeEach(() => {
  setSettings.mockClear()
  ;(window as any).api = {
    getSettings: vi.fn(async () => ({ theme: 'sepia', fontSize: 120 })),
    setSettings
  }
})

function Probe() {
  const { settings, setTheme, setFontSize } = useSettings()
  return (
    <div>
      <span data-testid="s">{`${settings.theme}/${settings.fontSize}`}</span>
      <button onClick={() => setTheme('black')}>preto</button>
      <button onClick={() => setFontSize(999)}>enorme</button>
    </div>
  )
}

describe('ThemeProvider', () => {
  it('carrega as configurações salvas e aplica as variáveis CSS do tema', async () => {
    render(<ThemeProvider><Probe /></ThemeProvider>)
    await waitFor(() => expect(screen.getByTestId('s').textContent).toBe('sepia/120'))
    expect(document.documentElement.style.getPropertyValue('--bg')).toBe('#f4ecd8')
  })

  it('setTheme troca o tema, atualiza o CSS e persiste via api.setSettings', async () => {
    render(<ThemeProvider><Probe /></ThemeProvider>)
    await waitFor(() => screen.getByText('sepia/120'))
    await act(async () => screen.getByText('preto').click())
    expect(screen.getByTestId('s').textContent).toBe('black/120')
    expect(document.documentElement.style.getPropertyValue('--bg')).toBe('#000000')
    expect(setSettings).toHaveBeenCalledWith({ theme: 'black' })
  })

  it('setFontSize limita o valor antes de salvar', async () => {
    render(<ThemeProvider><Probe /></ThemeProvider>)
    await waitFor(() => screen.getByText('sepia/120'))
    await act(async () => screen.getByText('enorme').click())
    expect(screen.getByTestId('s').textContent).toBe('sepia/200')
    expect(setSettings).toHaveBeenCalledWith({ fontSize: 200 })
  })
})
