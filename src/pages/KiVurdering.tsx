import { use, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { fetchKiVurdering } from '../data/loader'
import { BulletList } from '../components/BulletList'
import { FlipFrame } from '../components/FlipCard'
import { ChevronRightIcon } from '../components/Icons'
import { Markdown } from '../lib/markdown'
import { parseInline } from '../lib/inline'
import type { KiVurdering as KiVurderingData } from '../types'

// Two text colours on the page: slate-900 on light surfaces and bands, white on the dark back.
// Links have neither underline nor icon, so their shade keeps 3:1 against the text and 4.5:1 against the surface (WCAG 1.4.1, 1.4.3).
const TEXT = '[&_*]:text-inherit [&_a_svg]:hidden'
const LINKS = '[&_a]:text-brand-400 [&_a:hover]:text-brand-600'
const LINKS_DARK = '[&_a]:text-brand-300 [&_a:hover]:text-white'

function RowChevron({ open }: { open: boolean }) {
  return <ChevronRightIcon size={16} className={`ml-auto flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-90' : ''}`} />
}

function ExpandRow({ id, tittel, tekst }: KiVurderingData['bokser'][number]) {
  const [open, setOpen] = useState(false)
  const panelId = `ki-vurdering-${id}`

  return (
    <div>
      <h3>
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          aria-controls={panelId}
          className="w-full flex items-center gap-2 px-3.5 py-3.5 text-left cursor-pointer hover:bg-slate-50 active:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:bg-slate-100"
        >
          <span className="text-sm font-semibold">{tittel}</span>
          <RowChevron open={open} />
        </button>
      </h3>
      {open && (
        <div id={panelId} className={`px-3.5 pb-4 ${TEXT} ${LINKS} [&_.markdown>:first-child]:mt-0 [&_.markdown>:last-child]:mb-0`}>
          <Markdown source={tekst} />
        </div>
      )}
    </div>
  )
}

type Farge = KiVurderingData['kort'][number]['farge']

const BAND: Record<Farge, string> = {
  rod: 'bg-risk-red',
  oransje: 'bg-risk-orange',
  gul: 'bg-risk-yellow',
  gronn: 'bg-risk-green',
}

function Band({ farge, children }: { farge: Farge; children: ReactNode }) {
  return (
    <p className={`absolute inset-x-0 top-0 h-10 px-3.5 flex items-center text-sm font-semibold text-slate-900 ${BAND[farge]}`}>
      {children}
    </p>
  )
}

const FACE = 'flex flex-col px-3.5 pt-14 text-left'
// 15 px: at 16 px the answers break over two lines.
const TITLE = 'text-[0.9375rem] font-semibold leading-snug'

// Takes the height left over on its face, so the last row is level across the cards. Fixed to the shared height
// minus band, margin, rows and border: opening a row does not move it.
function Intro({ rows, border = 0, children }: { rows: number; border?: number; children: ReactNode }) {
  return <div style={{ minHeight: `calc(var(--ki-kort-h) - 4.25rem - ${rows} * (3rem + 1px) - ${border}px)` }}>{children}</div>
}

interface Section { tittel: string; punkter: string[]; lenke?: string; tillegg?: { tittel: string; punkter: string[] } }

// One row per section, one open at a time.
function CardBoxes({ id, sections, dark }: { id: string; sections: Section[]; dark?: boolean }) {
  const [open, setOpen] = useState<number | null>(null)

  return (
    <div className="-mx-3.5 mt-3">
      {sections.map((sec, i) => (
        <div key={sec.tittel} className={`border-t ${dark ? 'border-white/15' : 'border-slate-100'}`}>
          <button
            type="button"
            onClick={() => setOpen(o => (o === i ? null : i))}
            aria-expanded={open === i}
            aria-controls={`${id}-${i}`}
            className={`w-full min-h-12 px-3.5 flex items-center text-left text-sm font-semibold cursor-pointer transition-colors focus-visible:outline-none ${
              dark ? 'hover:bg-white/5 focus-visible:bg-white/10' : 'hover:bg-slate-50 focus-visible:bg-slate-100'
            }`}
          >
            {sec.tittel}
            <RowChevron open={open === i} />
          </button>
          {open === i && (
            <div id={`${id}-${i}`} className={`px-3.5 pb-4 text-sm leading-snug [&_ul]:space-y-1.5 ${TEXT} ${dark ? LINKS_DARK : LINKS}`}>
              <BulletList items={sec.punkter.map(p => parseInline(p))} />
              {sec.tillegg && (
                <div className="mt-4">
                  <p className="font-semibold">{sec.tillegg.tittel}</p>
                  <BulletList className="mt-2" items={sec.tillegg.punkter.map(p => parseInline(p))} />
                </div>
              )}
              {sec.lenke && <p className={`mt-3 ${dark ? 'text-xs leading-relaxed' : ''}`}>{parseInline(sec.lenke)}</p>}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export function KiVurdering() {
  const { bokser, kort } = use(fetchKiVurdering())
  const gridRef = useRef<HTMLDivElement>(null)

  // Collapsed cards share one row height (auto-rows-fr). An open box frees the rows,
  // and the last shared height keeps the other cards from shrinking.
  useLayoutEffect(() => {
    const grid = gridRef.current
    if (!grid) return
    const ro = new ResizeObserver(() => {
      if (grid.querySelector('[aria-expanded="true"]')) return
      // Measured without the last height, so the cards also shrink when the screen gets wider.
      grid.style.removeProperty('--ki-kort-h')
      grid.style.setProperty('--ki-kort-h', `${(grid.firstElementChild as HTMLElement).offsetHeight}px`)
    })
    ro.observe(grid)
    return () => ro.disconnect()
  }, [])

  return (
    <main className="flex-1 bg-slate-50 text-slate-900 px-4 pt-4 pb-8">
      <div className="max-w-2xl mx-auto">
        <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-2 auto-rows-fr gap-3 has-[[aria-expanded=true]]:auto-rows-auto has-[[aria-expanded=true]]:items-start">
          {kort.map((k, i) => (
            <FlipFrame
              key={k.id}
              label={`Snu kort ${i + 1}, ${k.tittel}`}
              flipOnCardClick={false}
              className="min-h-(--ki-kort-h) flex flex-col [&>.flip-card-inner]:flex-1"
              frontClassName={`bg-white border border-slate-200 shadow-sm ${FACE}`}
              backClassName={`bg-brand-700 text-white ${FACE}`}
              front={
                <>
                  <Band farge={k.farge}>{i + 1} · {k.tittel}</Band>
                  <Intro rows={1} border={2}>
                    <h3 className={TITLE}>{k.sporsmal}</h3>
                    <p className="mt-1 text-sm leading-snug">{k.oppsummering}</p>
                  </Intro>
                  <CardBoxes id={`ki-kort-${k.id}-forside`} sections={[{ tittel: k.etikett ?? 'Eksempler', punkter: k.eksempler, lenke: k.lenke }]} />
                </>
              }
              back={
                <>
                  <Band farge={k.farge}>{i + 1} · {k.tittel}</Band>
                  <Intro rows={k.tiltak?.length ? 2 : 1}>
                    <h3 className={TITLE}>{k.svar}</h3>
                  </Intro>
                  <CardBoxes
                    id={`ki-kort-${k.id}-bakside`}
                    sections={[
                      { tittel: 'Regler og unntak', punkter: k.regler, lenke: k.kilde },
                      { tittel: 'Tiltak', punkter: k.tiltak ?? [], ...(k.tiltakUnntak && { tillegg: { tittel: 'Hvis unntaket gjelder', punkter: k.tiltakUnntak } }) },
                    ].filter(sec => sec.punkter.length > 0)}
                    dark
                  />
                </>
              }
            />
          ))}
        </div>

        {/* Background after the cards, so the cards are the first thing on a phone screen. */}
        <section aria-labelledby="ki-vurdering-mer" className="mt-6">
          <h2 id="ki-vurdering-mer" className="px-1 mb-2 text-base font-semibold">Mer om vurderingen</h2>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
            {bokser.map(b => <ExpandRow key={b.id} {...b} />)}
          </div>
        </section>
      </div>
    </main>
  )
}
