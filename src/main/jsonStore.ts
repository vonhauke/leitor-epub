import fs from 'node:fs'

export class JsonStore<T> {
  constructor(
    private readonly filePath: string,
    private readonly defaults: T
  ) {}

  load(): T {
    for (const candidate of [this.filePath, this.filePath + '.bak']) {
      try {
        return JSON.parse(fs.readFileSync(candidate, 'utf-8')) as T
      } catch {
        // try the next candidate
      }
    }
    return structuredClone(this.defaults)
  }

  save(data: T): void {
    const tmp = this.filePath + '.tmp'
    fs.writeFileSync(tmp, JSON.stringify(data))
    if (fs.existsSync(this.filePath)) {
      fs.copyFileSync(this.filePath, this.filePath + '.bak')
    }
    fs.renameSync(tmp, this.filePath)
  }
}
