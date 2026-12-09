// Field names mirror the JSON content and stay Norwegian, so content authors
// see the same vocabulary in code and data.

export interface FlipCard {
  navn: string
  tagline: string
  alene: string
  sammen: string
  fotnote?: string
  kategori: string          // id matching an AppCategory
  oppsummering: string      // short one-line use case in Sammenligne
  overlapper?: string[]     // navn of apps with notable functional overlap
  lenke?: {
    tekst: string
    url: string
  }
  laast?: boolean // marks the card as gated content; only added to listings when the user has unlocked
}

export interface AppCategory {
  id: string
  navn: string
  beskrivelse?: string
  fargeBakgrunn: string  // Tailwind utility class, e.g. 'bg-sky-50'
}

export interface ArticleImage {
  src: string         // path relative to BASE_URL, e.g. "articles/viva-learning-sharepoint/01-dataflow.png"
  alt: string         // screen-reader description
  bildetekst: string  // caption explaining what the image shows
  kreditering?: string // source / credit line; omitted for the app's own images
}

export interface ArticleStep {
  tittel: string
  innhold: string // markdown-supported text
  bilde?: ArticleImage
}

export interface Article {
  id: string
  tittel: string
  ingress: string
  notat?: string // optional italic note shown under the lede – license or prerequisite warnings
  kategori: string
  tags: string[]
  alias?: string[] // search-only alternate/English terms, never displayed
  steg: ArticleStep[]
  videoUrl?: string
  relaterte?: string[] // article ids
  skjult?: boolean // if true: filtered out of listings; direct URL redirects to overview
  laast?: boolean // marks the article as gated content; only added to listings when the user has unlocked
  _veiledning?: string // internal comment in articles.json – not rendered anywhere
}

export interface ArticleCategory {
  id: string
  tittel: string
  beskrivelse: string
  kollapset?: boolean // if true: the overview shows only the heading until the user expands it
  artikler: Article[]
}

// Shared text body for video and course tiles. The renderer hides a missing or
// empty field; the CMS (cms/config.mjs) omits empty optional fields on save.
export interface SeOgHorBody {
  tittel: string      // heading
  beskrivelse: string // one or two sentences under the heading
  kilde?: string      // provider or origin, e.g. "Digital Norway"
  fotnote?: string    // smaller italic note shown last
}

export interface Video extends SeOgHorBody {
  id: string          // unique kebab-case id, appears in the URL
  fil: string         // path relative to BASE_URL, e.g. "videos/min-video.mp4"
  thumbnail?: string  // optional thumbnail path, e.g. "videos/thumbnails/min-video.png"
  laast?: boolean     // marks the video as gated content; only added to listings when the user has unlocked
}

export interface Course extends SeOgHorBody {
  id: string          // unique kebab-case id
  lenke: string       // external URL the user is sent to on click
  oppdatert?: string  // last update at the provider, YYYY-MM-DD; sorts the list, newest first
  thumbnail?: string  // optional thumbnail path under public/, e.g. "courses/thumbnails/datareisen.png"
  laast?: boolean     // marks the course as gated content; only added to listings when the user has unlocked
}

export interface KiVurderingKort {
  id: string          // unique kebab-case id
  tittel: string      // front, with the card number
  farge: 'rod' | 'oransje' | 'gul' | 'gronn' // stripe on both faces; number and title carry the meaning too
  sporsmal: string    // front, the question the card asks
  oppsummering: string // front, one line under the question
  etikett?: string    // front, title of the eksempler box; default «Eksempler»
  eksempler: string[] // front
  lenke?: string      // front, inline markdown link under eksempler, e.g. to the official list
  svar: string        // back, what to do
  regler: string[]    // back, box «Regler og unntak»; inline markdown links allowed
  tiltak?: string[]   // back, box «Tiltak»; missing or empty hides the box
  tiltakUnntak?: string[] // back, last in «Tiltak», under a divider titled «Hvis unntaket gjelder»
  kilde: string       // back, legal basis; inline markdown links to the AI Act Service Desk
}

export interface KiVurdering {
  bokser: { id: string; tittel: string; tekst: string }[] // expand boxes; tekst is markdown as in src/lib/markdown.tsx
  kort: KiVurderingKort[]
}

// Shape of the decrypted locked payload. Mirrors the public content arrays so
// merging into the listings is a simple per-category concatenation.
export interface LockedContent {
  cards?: FlipCard[]
  articles?: ArticleCategory[]
  videos?: Video[]
  courses?: Course[]
  hurtigtaster?: Oppslag[]
  hurtigtasterGrupper?: OppslagGroup[]
}

export type LicenseStatus = 'inkludert' | 'tillegg'

export type LicenseId = 'e5' | 'e7'

export interface LicenseFeature {
  navn: string
  status: Record<LicenseId, LicenseStatus>
  beskrivelse: string
}

export interface LicenseCategory {
  id: string
  navn: string
  tema: string
  funksjoner: LicenseFeature[]
}

export interface LicenseTheme {
  id: string
  navn: string
  beskrivelse: string
}

export interface LicenseOverview {
  kilde: string
  kildeUrl: string
  tema: LicenseTheme[]
  kategorier: LicenseCategory[]
}

/** A section in a grouped Oppslag list: entries whose first tag is `tag`. */
export interface OppslagGroup {
  tag: string
  title: string
  /** Subheadings, in this order; entries carry theirs in `undergruppe`. */
  undergrupper?: string[]
}

// `tittel` is the most established form; `undertittel` holds its acronym for
// search only. `alias` makes an entry findable by other names and shows as «Også kalt:».
// `kilde`, `nettsted` (inline markup) and `seOgsa` (entry ids) show as label lines under `forklaring`.
export interface Oppslag {
  id: string
  tittel: string
  undertittel?: string
  forklaring: string
  kilde?: string
  nettsted?: string
  tags: string[]
  alias?: string[]
  seOgsa?: string[]
  undergruppe?: string
}
