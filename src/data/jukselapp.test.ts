import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import type { Oppslag } from '../types'

const entries = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/jukselapp.json'), 'utf8'),
) as Oppslag[]
const ids = new Set(entries.map(e => e.id))

describe('jukselapp.json', () => {
  it('keeps sources, websites and cross-references in their own fields', () => {
    const bad = entries.filter(e => /(^|\s)(Kilde|Nettsted|Se også):/.test(e.forklaring)).map(e => e.id)
    expect(bad).toEqual([])
  })

  it('has label lines without a full stop', () => {
    const bad = entries.filter(e => [e.kilde, e.nettsted].some(v => v?.endsWith('.'))).map(e => e.id)
    expect(bad).toEqual([])
  })

  it('points «Se også» at other existing entries', () => {
    for (const e of entries) {
      for (const id of e.seOgsa ?? []) {
        expect(ids.has(id) && id !== e.id, `${e.id} → ${id}`).toBe(true)
      }
    }
  })
})
