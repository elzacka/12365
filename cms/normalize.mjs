// Rewrites what the CMS editor lets through into the markup the app's parsers render
// (src/lib/inline.tsx, src/lib/markdown.tsx, src/pages/ArticlePage.tsx).
// Runs on every CMS save (cms/config.mjs) and in src/data/content-markup.test.ts.

// Values that are paths, URLs, ids or key combinations, never prose.
const VERBATIM = new Set(['id', 'url', 'src', 'fil', 'thumbnail', 'kildeUrl', 'tag', 'tags'])

const outsideCodeAndUrls = (text, fix) =>
  text.split(/(`[^`\n]*`|\]\([^)\s]*\))/).map((part, i) => (i % 2 ? part : fix(part))).join('')

// `_x_` and `__x__` are standard Markdown, but the app renders only `*x*` and `**x**`.
const starEmphasis = text => outsideCodeAndUrls(text, part => part
  .replace(/(?<![\w\\])__(?=\S)([^_\n]*?\S)__(?!\w)/g, '**$1**')
  .replace(/(?<![\w\\*])_(?=\S)([^_\n]*?\S)_(?![\w*])/g, '*$1*'))

export function normalizeText(text, key) {
  let out = text.replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').trim()
  if (VERBATIM.has(key) || /^https?:\/\//.test(out)) return out
  if (key === 'forklaring' && !/\s/.test(out)) return out // a key combination like CTRL+_
  out = starEmphasis(out)
  // Article steps render a list only with «◦».
  if (key === 'innhold') out = out.replace(/^(\s*)[-*•]\s+/gm, '$1◦ ')
  return out
}

// Walks plain JSON and the Immutable.js data the CMS hands to preSave; list items take the list's key.
// Drops `false` fields: the app reads a missing flag as false, and the CMS writes an unticked box as false.
export function normalize(value, key = '') {
  if (typeof value === 'string') return normalizeText(value, key)
  if (Array.isArray(value)) return value.map(v => normalize(v, key))
  if (value && typeof value.toJS === 'function') {
    if (typeof value.push === 'function') return value.map(v => normalize(v, key))
    return value.filter(v => v !== false).map((v, k) => normalize(v, k))
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== false).map(([k, v]) => [k, normalize(v, k)]))
  }
  return value
}
