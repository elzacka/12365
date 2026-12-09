import { describe, it, expect, vi, beforeAll } from 'vitest'
import { Suspense } from 'react'
import { render, screen, fireEvent, act } from '@testing-library/react'
import type { Oppslag } from '../types'

const ORD: Oppslag[] = [
  { id: 'a', tittel: 'Alfa', forklaring: 'Første. Ligner beta.', tags: ['ki', 'metode'] },
  { id: 'b', tittel: 'Beta', forklaring: 'Andre.', tags: ['ki'] },
  { id: 'c', tittel: 'Gamma', forklaring: 'Tredje.', tags: ['metode'] },
  // The longer text scores lower, so only the tie-break puts Delta first.
  { id: 'e', tittel: 'Epsilon', forklaring: 'Kilde.', tags: ['analyse'] },
  { id: 'd', tittel: 'Delta', forklaring: 'Femte med en lang forklaring om noe helt annet. Kilde.', tags: ['analyse'] },
  { id: 'k', tittel: 'Kildekritikk', forklaring: 'Sjette.', tags: ['analyse'] },
  { id: 'z', tittel: 'Zeta', forklaring: 'Sjuende.', kilde: 'SNL', tags: ['annet'], alias: ['Z'], seOgsa: ['b'] },
]

// One stable promise: `use()` suspends again on every new one.
const loaded = Promise.resolve(ORD)
vi.mock('../data/loader', () => ({ fetchJukselapp: () => loaded }))

beforeAll(() => {
  window.scrollTo = () => {}
  Element.prototype.scrollIntoView = () => {}
  window.matchMedia ??= ((query: string) => ({
    matches: false, media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  })) as typeof window.matchMedia
})

async function renderPage() {
  const { Jukselapp } = await import('./Jukselapp')
  await act(async () => {
    render(<Suspense fallback={null}><Jukselapp /></Suspense>)
  })
}

// Screen-reader version of the filter line.
const summary = () => document.querySelector('[aria-live="polite"]')?.textContent

const expand = (title: string) => fireEvent.click(screen.getByRole('button', { name: new RegExp(title) }))
const clickTag = (tag: string) =>
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`(merket|filter) ${tag}$`) }))

describe('Jukselapp', () => {
  it('shows no summary unfiltered, then the entries with every selected tag', async () => {
    await renderPage()
    expect(summary()).toBe('')

    expand('Alfa')
    clickTag('ki')
    expect(summary()).toBe('2 oppslag merket ki')

    // The entry stays open, so a second tag can be picked from it.
    clickTag('metode')
    expect(summary()).toBe('1 oppslag merket ki og metode')
    expect(screen.queryByText('Beta')).toBeNull()
    expect(screen.getByRole('button', { name: /Alfa/ })).toHaveAttribute('aria-expanded', 'true')

    fireEvent.click(screen.getAllByRole('button', { name: 'Fjern filter ki' })[0])
    expect(summary()).toBe('2 oppslag merket metode')
  })

  it('sorts search hits alphabetically once a tag filter is on', async () => {
    await renderPage()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'beta' } })
    const titles = () => screen.getAllByRole('button', { name: /^(Alfa|Beta)/ }).map(b => b.textContent?.slice(0, 4))
    expect(titles()).toEqual(['Beta', 'Alfa'])

    expand('Beta')
    clickTag('ki')
    expect(titles()).toEqual(['Alfa', 'Beta'])
  })

  it('ranks name hits first, then text hits, each alphabetically', async () => {
    await renderPage()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'kilde' } })
    expect(screen.getAllByRole('button', { name: /^(Kilde|Delta|Epsilon)/ }).map(b => b.textContent?.slice(0, 5)))
      .toEqual(['Kilde', 'Delta', 'Epsil'])
  })

  it('summarises search results', async () => {
    await renderPage()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'G' } })
    expect(summary()).toBe('1 treff på «G»')
  })

  it('shows source, other names and «Se også» under the text, and opens the related entry', async () => {
    await renderPage()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zeta' } })
    expand('Zeta')
    const meta = document.querySelector('#ord-body-z dl')?.textContent
    expect(meta).toBe('Kilde: SNLOgså kalt: ZSe også: Beta')

    fireEvent.click(screen.getByRole('button', { name: 'Beta' }))
    expect(screen.getByRole('searchbox')).toHaveValue('')
    expect(screen.getByRole('button', { name: /^Beta/ })).toHaveAttribute('aria-expanded', 'true')
  })
})
