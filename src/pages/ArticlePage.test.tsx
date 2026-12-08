import { describe, it, expect, vi, beforeAll } from 'vitest'
import { Suspense } from 'react'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Article, ArticleCategory, LockedContent } from '../types'
import { AuthContext, type AuthContextValue } from '../auth/context'

const step = { tittel: 'Steg', innhold: 'Tekst' }
const open: Article = { id: 'apen', tittel: 'Åpen', ingress: 'Åpen ingress', kategori: 'teams', tags: [], steg: [step] }
const gated: Article = { id: 'skjult', tittel: 'Skjult', ingress: 'Skjult ingress', kategori: 'teams', tags: [], steg: [step], laast: true }
const PUBLIC: ArticleCategory[] = [{ id: 'teams', tittel: 'Teams', beskrivelse: '', artikler: [open] }]
const LOCKED: LockedContent = { articles: [{ id: 'teams', tittel: 'Teams', beskrivelse: '', artikler: [gated] }] }

// One stable promise: `use()` suspends again on every new one.
const loaded = Promise.resolve(PUBLIC)
vi.mock('../data/loader', () => ({ fetchArticles: () => loaded }))

beforeAll(() => {
  window.scrollTo = () => {}
  Element.prototype.scrollIntoView = () => {}
  Element.prototype.scrollTo = () => {}
  HTMLDialogElement.prototype.showModal ??= function () {}
  window.matchMedia ??= ((query: string) => ({
    matches: false, media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  })) as typeof window.matchMedia
})

async function renderAt(path: string, auth: Partial<AuthContextValue>) {
  const { ArticlePage } = await import('./ArticlePage')
  const value: AuthContextValue = {
    unlocked: false, restoring: false, locked: null, unlock: async () => {}, lock: () => {}, ...auth,
  }
  await act(async () => {
    render(
      <AuthContext.Provider value={value}>
        <MemoryRouter initialEntries={[path]}>
          <Suspense fallback={null}>
            <Routes>
              <Route path="/gjor-sann" element={<p>Oversikt</p>} />
              <Route path="/gjor-sann/:kategoriId/:artikkelId" element={<ArticlePage />} />
            </Routes>
          </Suspense>
        </MemoryRouter>
      </AuthContext.Provider>,
    )
  })
}

describe('ArticlePage, gated links', () => {
  it('waits for the saved key before deciding', async () => {
    await renderAt('/gjor-sann/teams/skjult', { restoring: true })
    expect(screen.queryByText('Oversikt')).toBeNull()
    expect(screen.queryByText('Fant ikke veiledningen')).toBeNull()
  })

  it('offers to unlock when locked, without naming the article', async () => {
    await renderAt('/gjor-sann/teams/skjult', {})
    expect(screen.getByRole('heading', { name: 'Fant ikke veiledningen' })).toBeTruthy()
    expect(screen.queryByText('Skjult')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Lås opp' }))
    expect(screen.getByLabelText('Passordfrase')).toBeTruthy()
  })

  it('redirects an unknown id when unlocked', async () => {
    await renderAt('/gjor-sann/teams/finnes-ikke', { unlocked: true, locked: LOCKED })
    expect(screen.getByText('Oversikt')).toBeTruthy()
  })

  it('shares a gated article as a bare link', async () => {
    const share = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })

    await renderAt('/gjor-sann/teams/skjult', { unlocked: true, locked: LOCKED })
    fireEvent.click(screen.getByRole('button', { name: 'Del veiledningen' }))
    expect(share).toHaveBeenLastCalledWith({ url: expect.stringMatching(/gjor-sann\/teams\/skjult$/) })
  })

  it('shares a public article with title and lead', async () => {
    const share = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })

    await renderAt('/gjor-sann/teams/apen', {})
    fireEvent.click(screen.getByRole('button', { name: 'Del veiledningen' }))
    expect(share).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Åpen', text: 'Åpen ingress' }))
  })

  it('shows step chips only with more than one step', async () => {
    await renderAt('/gjor-sann/teams/apen', {})
    expect(screen.queryByRole('navigation', { name: 'Steg-oversikt' })).toBeNull()
    expect(screen.queryByText(/Steg 1 av 1/)).toBeNull()
  })
})
