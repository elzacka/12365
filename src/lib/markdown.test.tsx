import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Markdown } from './markdown'
import { stripLinks } from './inline'

function renderMarkdown(source: string) {
  return render(
    <MemoryRouter>
      <Markdown source={source} />
    </MemoryRouter>
  )
}

describe('Markdown', () => {
  it('renders headings at levels 1-4', () => {
    renderMarkdown('# H1\n\n## H2\n\n### H3\n\n#### H4')
    expect(screen.getByRole('heading', { level: 1, name: 'H1' })).toBeDefined()
    expect(screen.getByRole('heading', { level: 2, name: 'H2' })).toBeDefined()
    expect(screen.getByRole('heading', { level: 3, name: 'H3' })).toBeDefined()
    expect(screen.getByRole('heading', { level: 4, name: 'H4' })).toBeDefined()
  })

  it('renders bold and italic inline', () => {
    const { container } = renderMarkdown('Dette er **fett** og *kursiv*.')
    expect(container.querySelector('strong')?.textContent).toBe('fett')
    expect(container.querySelector('em')?.textContent).toBe('kursiv')
  })

  it('renders <sup> as superscript and a paragraph starting with it as a footnote', () => {
    const { container } = renderMarkdown('Mobilen<sup>*</sup> opp.\n\n<sup>*</sup>Eller PC')
    const [text, note] = container.querySelectorAll('p')
    expect(text.querySelector('sup')?.textContent).toBe('*')
    expect(text.className).toContain('text-sm')
    expect(note.querySelector('sup')?.textContent).toBe('*')
    expect(note.className).toContain('text-xs')
    expect(note.textContent).toBe('*Eller PC')
  })

  it('renders --- as a horizontal rule', () => {
    const { container } = renderMarkdown('Over\n\n---\n\nUnder')
    expect(container.querySelector('hr')).not.toBeNull()
    expect(container.querySelectorAll('p')).toHaveLength(2)
  })

  it('renders a paragraph of > lines as muted, line breaks kept', () => {
    const { container } = renderMarkdown('> **Psst…**\n> KI kan bomme.')
    const p = container.querySelector('p')
    expect(p?.className).toContain('text-slate-500')
    expect(p?.querySelector('strong')?.textContent).toBe('Psst…')
    expect(p?.querySelectorAll('br')).toHaveLength(1)
    expect(p?.textContent).toBe('Psst…KI kan bomme.')
  })

  it('renders an unordered list', () => {
    renderMarkdown('- en\n- to\n- tre')
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[0].textContent).toBe('en')
  })

  it('renders an ordered list', () => {
    const { container } = renderMarkdown('1. en\n2. to')
    expect(container.querySelector('ol')).not.toBeNull()
    expect(container.querySelectorAll('li')).toHaveLength(2)
  })

  it('renders external links with target=_blank and rel=noopener', () => {
    const { container } = renderMarkdown('[Microsoft](https://microsoft.com)')
    const a = container.querySelector('a')
    expect(a?.getAttribute('href')).toBe('https://microsoft.com')
    expect(a?.getAttribute('target')).toBe('_blank')
    expect(a?.getAttribute('rel')).toContain('noopener')
  })

  it('renders internal /paths as React Router links without target', () => {
    const { container } = renderMarkdown('[Personvern](/personvern)')
    const a = container.querySelector('a')
    expect(a?.getAttribute('href')).toBe('/personvern')
    expect(a?.getAttribute('target')).toBeNull()
  })

  it('renders a link title as the title attribute', () => {
    const { container } = renderMarkdown('[PWA](https://example.com "Progressive Web App")')
    const a = container.querySelector('a')
    expect(a?.getAttribute('href')).toBe('https://example.com')
    expect(a?.getAttribute('title')).toBe('Progressive Web App')
  })

  it('keeps single line breaks inside a paragraph', () => {
    const { container } = renderMarkdown('linje 1\nlinje 2')
    expect(container.querySelectorAll('br')).toHaveLength(1)
  })

  it('stripLinks keeps only the link label', () => {
    expect(stripLinks('Nettsted: [epoch.ai](https://epoch.ai/).')).toBe('Nettsted: epoch.ai.')
    expect(stripLinks('Uten lenke.')).toBe('Uten lenke.')
  })
})
