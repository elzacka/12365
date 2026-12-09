// Sveltia CMS configuration, loaded by cms/index.html; dev server only.
// Field order matches the key order in the JSON files, or a save reorders keys
// (checked by src/data/cms-config.test.ts, which also checks values against the fields).
import { APP_CATEGORIES } from '../src/data/appCategories.ts'
import { GROUPS } from '../src/data/hurtigtaster.ts'
import { normalize } from './normalize.mjs'

const ID_PATTERN = ['^[a-z0-9][a-z0-9æøå-]*$', 'Bare små bokstaver, tall og bindestrek']
const id = (hint) => ({ name: 'id', label: 'Id', pattern: ID_PATTERN, ...(hint && { hint }) })
const linkedId = id('Brukes i lenker. Endre bare hvis du vet at ingen lenker peker hit')

const INLINE = 'Markering: `**fet**`, `*kursiv*`, `[tekst](adresse)`'
const markupText = (name, label, hint, extra = {}) => ({ name, label, widget: 'text', hint, ...extra })
const inlineList = (name, label, extra = {}) => ({ name, label, widget: 'list', hint: INLINE, ...extra })

const objectList = (name, label, summary, fields, extra = {}) =>
  ({ name, label, widget: 'list', summary, collapsed: 'auto', fields, ...extra })

const laast = { name: 'laast', widget: 'hidden', default: true }

const cardFields = [
  { name: 'navn', label: 'Navn' },
  { name: 'tagline', label: 'Forsiden' },
  { name: 'alene', label: 'Hva den gjør', widget: 'text' },
  { name: 'sammen', label: 'Sammen med andre', widget: 'text' },
  { name: 'fotnote', label: 'Fotnote', widget: 'text', required: false },
  {
    name: 'kategori', label: 'Kategori', widget: 'select',
    options: APP_CATEGORIES.map(c => ({ label: c.navn, value: c.id })),
  },
  { name: 'oppsummering', label: 'Oppsummering i Sammenligne' },
  {
    name: 'overlapper', label: 'Overlapper med', widget: 'relation', multiple: true, required: false,
    collection: 'innhold', file: 'kort', value_field: 'kort.*.navn',
  },
  {
    name: 'lenke', label: 'Lenke', widget: 'object',
    fields: [{ name: 'tekst', label: 'Lenketekst' }, { name: 'url', label: 'Adresse' }],
  },
]

const stepFields = [
  { name: 'tittel', label: 'Tittel' },
  markupText('innhold', 'Innhold',
    `${INLINE}, \`\` \`kode\` \`\`. Punkter: \`◦ punkt\`. Nummerert: \`1. punkt\`. Tom linje mellom avsnitt og før en liste`),
  {
    name: 'bilde', label: 'Bilde', widget: 'object', required: false, collapsed: 'auto',
    fields: [
      { name: 'src', label: 'Filsti', hint: 'Sti fra mappen public/, for eksempel articles/mappe/bilde.png' },
      { name: 'alt', label: 'Alternativ tekst' },
      { name: 'bildetekst', label: 'Bildetekst', required: false },
      { name: 'kreditering', label: 'Kreditering', required: false },
    ],
  },
]

const articleFields = [
  linkedId,
  { name: 'tittel', label: 'Tittel' },
  { name: 'ingress', label: 'Ingress', widget: 'text' },
  { name: 'kategori', label: 'Kategori-id', hint: 'Samme som id-en til kategorien artikkelen ligger i' },
  { name: 'tags', label: 'Søkeord', widget: 'list' },
  { name: 'alias', label: 'Andre navn', widget: 'list', required: false },
  objectList('steg', 'Steg', '{{tittel}}', stepFields),
  { name: 'relaterte', label: 'Relaterte veiledninger (id)', widget: 'list', required: false },
  { name: 'notat', label: 'Notat', widget: 'text', required: false },
]

const categoryFields = (articles) => [
  linkedId,
  { name: 'tittel', label: 'Tittel' },
  { name: 'beskrivelse', label: 'Beskrivelse' },
  objectList('artikler', 'Veiledninger', '{{tittel}}', articles),
  { name: 'kollapset', label: 'Lukket som standard', widget: 'boolean', required: false },
]

const seOgHorBody = [
  { name: 'tittel', label: 'Tittel' },
  { name: 'beskrivelse', label: 'Beskrivelse', widget: 'text' },
  { name: 'kilde', label: 'Kilde', required: false },
]

const videoFields = [
  id('Vises i adressen'),
  { name: 'fil', label: 'Videofil', hint: 'Sti fra mappen public/, for eksempel videos/min-video.mp4' },
  ...seOgHorBody,
  { name: 'fotnote', label: 'Fotnote', required: false },
  { name: 'thumbnail', label: 'Miniatyrbilde', required: false, hint: 'Sti fra mappen public/, for eksempel videos/thumbnails/min-video.png' },
]

const courseFields = [
  id(),
  ...seOgHorBody,
  {
    name: 'oppdatert', label: 'Sist oppdatert hos tilbyderen', widget: 'datetime', required: false,
    format: 'YYYY-MM-DD', time_format: false,
  },
  { name: 'fotnote', label: 'Fotnote', required: false },
  { name: 'lenke', label: 'Adresse' },
  { name: 'thumbnail', label: 'Miniatyrbilde', required: false, hint: 'Sti fra mappen public/, for eksempel courses/thumbnails/kurs.png' },
]

const shortcutFields = (tags) => [
  linkedId,
  { name: 'tittel', label: 'Handling' },
  { name: 'forklaring', label: 'Taster', hint: 'For eksempel CTRL+SKIFT+M' },
  tags,
  {
    name: 'undergruppe', label: 'Undergruppe', widget: 'select', required: false,
    options: [...new Set(GROUPS.flatMap(g => g.undergrupper ?? []))].sort((a, b) => a.localeCompare(b, 'nb')),
    hint: 'Må stå i listen for gruppen i src/data/hurtigtaster.ts',
  },
]

const groupTags = {
  name: 'tags', label: 'Gruppe', widget: 'select', multiple: true, max: 2,
  options: GROUPS.map(g => ({ label: g.title, value: g.tag })),
  hint: 'Appen først. «Internasjonale tegn» kan stå foran appen',
}

export const config = {
  load_config_file: false,
  app_title: 'Rediger innhold – 1-2-365',
  logo: { src: '/12365/favicon.svg' },
  backend: { name: 'github', repo: 'elzacka/12365', branch: 'main' },
  // The preview renders standard Markdown, not the app's markup: check changes in the app instead.
  editor: { preview: false },
  media_folder: 'public/articles',
  public_folder: 'articles',
  output: {
    omit_empty_optional_fields: true,
    json: { indent_style: 'space', indent_size: 2 },
  },
  collections: [
    {
      name: 'innhold',
      label: 'Innhold',
      files: [
        {
          name: 'kort', label: 'Appkort', file: 'public/content/cards.json',
          fields: [objectList('kort', 'Kort', '{{navn}}', cardFields, { root: true })],
        },
        {
          name: 'artikler', label: 'Veiledninger', file: 'public/content/articles.json',
          fields: [objectList('kategorier', 'Kategorier', '{{tittel}}', categoryFields(articleFields), { root: true })],
        },
        {
          name: 'ki-vurdering', label: 'KI-vurdering', file: 'public/content/ki-vurdering.json',
          fields: [
            objectList('bokser', 'Mer om vurderingen', '{{tittel}}', [
              id(),
              { name: 'tittel', label: 'Tittel' },
              markupText('tekst', 'Tekst',
                `${INLINE}. Mellomtittel: \`#### Tittel\`. Punkter: \`- punkt\`. Nummerert: \`1. punkt\`. Tom linje mellom avsnitt`),
            ]),
            objectList('kort', 'Kort', '{{tittel}}', [
              id(),
              { name: 'tittel', label: 'Tittel' },
              {
                name: 'farge', label: 'Farge', widget: 'select',
                options: [
                  { label: 'Rød', value: 'rod' }, { label: 'Oransje', value: 'oransje' },
                  { label: 'Gul', value: 'gul' }, { label: 'Grønn', value: 'gronn' },
                ],
              },
              { name: 'sporsmal', label: 'Spørsmål' },
              { name: 'oppsummering', label: 'Oppsummering' },
              { name: 'etikett', label: 'Overskrift over eksemplene', required: false, hint: 'Viser «Eksempler» hvis feltet er tomt' },
              inlineList('eksempler', 'Eksempler'),
              { name: 'lenke', label: 'Lenke under eksemplene', required: false, hint: INLINE },
              { name: 'svar', label: 'Svar', widget: 'text' },
              inlineList('regler', 'Regler og unntak'),
              inlineList('tiltak', 'Tiltak', { required: false }),
              inlineList('tiltakUnntak', 'Hvis unntaket gjelder', { required: false }),
              { name: 'kilde', label: 'Kilde', hint: INLINE },
            ]),
          ],
        },
        {
          name: 'videoer', label: 'Videoer', file: 'public/content/videos.json',
          fields: [objectList('videoer', 'Videoer', '{{tittel}}', videoFields, { root: true })],
        },
        {
          name: 'kurs', label: 'Kurs', file: 'public/content/courses.json',
          fields: [objectList('kurs', 'Kurs', '{{tittel}}', courseFields, { root: true })],
        },
        {
          name: 'lisenser', label: 'Lisensoversikt', file: 'public/content/license-overview.json',
          fields: [
            { name: 'kilde', label: 'Kilde' },
            { name: 'kildeUrl', label: 'Adresse til kilden' },
            objectList('tema', 'Tema', '{{navn}}', [
              id(),
              { name: 'navn', label: 'Navn' },
              { name: 'beskrivelse', label: 'Beskrivelse', widget: 'text' },
            ]),
            objectList('kategorier', 'Kategorier', '{{navn}}', [
              id(),
              { name: 'navn', label: 'Navn' },
              {
                name: 'tema', label: 'Tema', widget: 'relation',
                collection: 'innhold', file: 'lisenser', value_field: 'tema.*.id', display_fields: ['tema.*.navn'],
              },
              objectList('funksjoner', 'Funksjoner', '{{navn}}', [
                { name: 'navn', label: 'Navn' },
                {
                  name: 'status', label: 'Status', widget: 'object',
                  fields: ['e5', 'e7'].map(l => ({
                    name: l, label: l.toUpperCase(), widget: 'select',
                    options: [{ label: 'Inkludert', value: 'inkludert' }, { label: 'Tillegg', value: 'tillegg' }],
                  })),
                },
                { name: 'beskrivelse', label: 'Beskrivelse', widget: 'text' },
              ]),
            ]),
          ],
        },
        {
          name: 'jukselapp', label: 'Jukselapp', file: 'public/content/jukselapp.json',
          fields: [objectList('ord', 'Ord', '{{tittel}}', [
            id(),
            { name: 'tittel', label: 'Ord' },
            { name: 'undertittel', label: 'Forkortelse', required: false, hint: 'Vises ikke, men gir treff i søket' },
            markupText('forklaring', 'Forklaring', `${INLINE}. Tom linje mellom avsnitt. Bare setninger: kilde, nettsted og henvisninger har egne felt`),
            { name: 'kilde', label: 'Kilde', required: false, hint: `${INLINE}. Uten punktum` },
            { name: 'nettsted', label: 'Nettsted', required: false, hint: `${INLINE}. Uten punktum` },
            { name: 'tags', label: 'Emner', widget: 'list' },
            { name: 'alias', label: 'Også kalt', widget: 'list', required: false },
            {
              name: 'seOgsa', label: 'Se også', widget: 'relation', multiple: true, required: false,
              collection: 'innhold', file: 'jukselapp', value_field: 'ord.*.id', display_fields: ['ord.*.tittel'],
            },
          ], { root: true })],
        },
        {
          name: 'hurtigtaster', label: 'Hurtigtaster', file: 'public/content/hurtigtaster.json',
          fields: [objectList('taster', 'Hurtigtaster', '{{tittel}}: {{forklaring}}', shortcutFields(groupTags), { root: true })],
        },
      ],
    },
    {
      name: 'laast',
      label: 'Låst innhold',
      files: [
        {
          name: 'kilde',
          label: 'Kilde for låst innhold (kjør npm run lock etterpå)',
          file: 'dev_only/locked-content.source.json',
          fields: [
            objectList('cards', 'Appkort', '{{navn}}', [...cardFields.map(f => (f.name === 'overlapper'
              ? { name: 'overlapper', label: 'Overlapper med', widget: 'list', required: false }
              : f)), laast], { required: false }),
            objectList('articles', 'Veiledninger', '{{tittel}}',
              categoryFields([...articleFields, laast]), { required: false }),
            objectList('videos', 'Videoer', '{{tittel}}', [...videoFields, laast], { required: false }),
            objectList('courses', 'Kurs', '{{tittel}}', [...courseFields, laast], { required: false }),
            // Gated sections have their own tags, so these are free text.
            objectList('hurtigtaster', 'Hurtigtaster', '{{tittel}}: {{forklaring}}', shortcutFields(
              { name: 'tags', label: 'Gruppe', widget: 'list' },
            ).map(f => (f.name === 'undergruppe' ? { name: 'undergruppe', label: 'Undergruppe', required: false } : f)),
            { required: false }),
            objectList('hurtigtasterGrupper', 'Grupper av hurtigtaster', '{{title}}', [
              { name: 'tag', label: 'Gruppe' },
              { name: 'title', label: 'Tittel' },
              { name: 'undergrupper', label: 'Undergrupper', widget: 'list', required: false },
            ], { required: false }),
          ],
        },
      ],
    },
  ],
}

// Every save goes through the markup the app renders, so the files hold only that.
export const preSave = {
  name: 'preSave',
  handler: ({ entry }) => normalize(entry.get('data')),
}
