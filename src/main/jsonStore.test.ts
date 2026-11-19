import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { JsonStore } from './jsonStore'

type Data = { n: number }
const defaults: Data = { n: 0 }
let dir: string
let file: string

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jsonstore-'))
  file = path.join(dir, 'data.json')
})
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

describe('JsonStore', () => {
  it('load devolve defaults quando o arquivo não existe', () => {
    expect(new JsonStore(file, defaults).load()).toEqual(defaults)
  })

  it('save e load fazem round trip', () => {
    const s = new JsonStore<Data>(file, defaults)
    s.save({ n: 7 })
    expect(new JsonStore<Data>(file, defaults).load()).toEqual({ n: 7 })
  })

  it('load usa o .bak quando o arquivo principal está corrompido', () => {
    const s = new JsonStore<Data>(file, defaults)
    s.save({ n: 1 })
    s.save({ n: 2 })
    fs.writeFileSync(file, '{')
    expect(s.load()).toEqual({ n: 1 })
  })

  it('load devolve defaults quando arquivo e .bak estão corrompidos', () => {
    const s = new JsonStore<Data>(file, defaults)
    s.save({ n: 1 })
    s.save({ n: 2 })
    fs.writeFileSync(file, '{')
    fs.writeFileSync(file + '.bak', '{')
    expect(s.load()).toEqual(defaults)
  })

  it('save não deixa .tmp para trás', () => {
    new JsonStore<Data>(file, defaults).save({ n: 3 })
    expect(fs.existsSync(file + '.tmp')).toBe(false)
  })
})
