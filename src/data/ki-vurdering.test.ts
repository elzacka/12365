import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

interface Kort { id: string; kilde: string; [key: string]: unknown }
const data = JSON.parse(readFileSync(resolve(process.cwd(), 'public/content/ki-vurdering.json'), 'utf8'))
const links = (text: string) => [...text.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)].map(([, label, url]) => ({ label, url }))
const strings = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []
const all = strings(data).flatMap(links)
const ROMAN: Record<string, string> = { I: '1', II: '2', III: '3', IV: '4', V: '5' }
const ACT = /ai-act-service-desk\.ec\.europa\.eu\/en\/ai-act\/(article|annex)-(\d+)$/

describe('KI-vurdering references', () => {
  it('links use https', () => {
    expect(all.filter(l => !l.url.startsWith('https://'))).toEqual([])
  })

  it('an AI Act link goes to the article or annex its label names', () => {
    const wrong = all.filter(({ label, url }) => {
      const m = url.match(ACT)
      if (!m) return false
      const named = m[1] === 'article'
        ? label.match(/(?:art\.|artikkel)\s+(\d+)/i)?.[1]
        : ROMAN[label.match(/vedlegg\s+([IVX]+)/i)?.[1] ?? '']
      return named !== undefined && named !== m[2] // a label like «Unntakene» names no number
    })
    expect(wrong).toEqual([])
  })

  it('a Lovdata link to a section or GDPR article matches its label', () => {
    const wrong = all.filter(({ label, url }) => {
      const sec = decodeURIComponent(url).match(/lovdata\.no\/.*\/§([\d-]+)$/)?.[1]
      const gdpr = url.match(/lovdata\.no\/.*\/gdpr\/a(\d+)$/)?.[1]
      if (sec) return !label.includes(`§ ${sec}`) && !/taushetsplikt/.test(label)
      if (gdpr) return !label.includes(`art. ${gdpr}`)
      return false
    })
    expect(wrong).toEqual([])
  })

  it('every AI Act provision a card links to is in its kilde', () => {
    const missing = (data.kort as Kort[]).flatMap(k => {
      const { kilde, ...rest } = k
      const cited = new Set(links(kilde).map(l => l.url))
      return strings(rest).flatMap(links).filter(l => ACT.test(l.url) && !cited.has(l.url)).map(l => `${k.id}: ${l.url}`)
    })
    expect(missing).toEqual([])
  })
})
