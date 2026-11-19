import fs from 'node:fs'

type ReadResult<T> = { ok: true; value: T } | { ok: false; reason: 'missing' | 'corrupt' }

function read<T>(file: string): ReadResult<T> {
  let raw: string
  try {
    raw = fs.readFileSync(file, 'utf-8')
  } catch (err) {
    return { ok: false, reason: (err as NodeJS.ErrnoException).code === 'ENOENT' ? 'missing' : 'corrupt' }
  }
  try {
    return { ok: true, value: JSON.parse(raw) as T }
  } catch {
    return { ok: false, reason: 'corrupt' }
  }
}

/** O Windows às vezes recusa o rename por instantes (antivírus, indexador): tenta de novo. */
function renameWithRetry(from: string, to: string): void {
  for (let attempt = 0; ; attempt++) {
    try {
      fs.renameSync(from, to)
      return
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code
      if (attempt >= 5 || (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES')) throw err
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25 * (attempt + 1))
    }
  }
}

export class JsonStore<T> {
  constructor(
    private readonly filePath: string,
    private readonly defaults: T
  ) {}

  load(): T {
    const main = read<T>(this.filePath)
    if (main.ok) return main.value
    // Existe mas está ilegível: guarda de lado para que um save futuro não o destrua.
    if (main.reason === 'corrupt') this.quarantine(this.filePath)

    const backup = read<T>(this.filePath + '.bak')
    if (backup.ok) return backup.value
    if (backup.reason === 'corrupt') this.quarantine(this.filePath + '.bak')
    return structuredClone(this.defaults)
  }

  save(data: T): void {
    const tmp = this.filePath + '.tmp'
    // fsync antes do rename: sem isso, uma queda de energia pode deixar o arquivo novo vazio.
    const fd = fs.openSync(tmp, 'w')
    try {
      fs.writeSync(fd, JSON.stringify(data))
      fs.fsyncSync(fd)
    } finally {
      fs.closeSync(fd)
    }
    // Só vira backup o que está legível; nunca um arquivo corrompido por cima de um .bak bom.
    if (read<T>(this.filePath).ok) fs.copyFileSync(this.filePath, this.filePath + '.bak')
    renameWithRetry(tmp, this.filePath)
  }

  private quarantine(file: string): void {
    try {
      fs.renameSync(file, `${file}.corrupt-${Date.now()}`)
    } catch {
      // não conseguiu guardar: segue com o que tem
    }
  }
}
