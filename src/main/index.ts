import { app, BrowserWindow } from 'electron'
import { join } from 'node:path'
import { JsonStore } from './jsonStore'
import { Library } from './library'
import { UserData, defaultAppData } from './userData'
import { registerIpc } from './ipc'
import type { AppData } from '../shared/types'

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 520,
    minHeight: 480,
    title: 'Leitor',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })
  // O app é uma página só: nada de navegar para outro endereço nem abrir janelas novas.
  win.webContents.on('will-navigate', (e, url) => {
    if (url !== win.webContents.getURL()) e.preventDefault()
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  // SPIKE: expõe o texto do livro à acessibilidade do macOS o tempo todo, para que o
  // "Falar tela" / "Falar seleção" nativo consiga ler a página sem precisar de VoiceOver.
  app.setAccessibilitySupportEnabled(true)
  const dataDir = app.getPath('userData')
  const store = new JsonStore<AppData>(join(dataDir, 'data.json'), defaultAppData())
  registerIpc(new Library(dataDir, store), new UserData(store))
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
