import { use, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { fetchKiVurdering } from '../data/loader'
import { BulletList } from '../components/BulletList'
import { FlipFrame } from '../components/FlipCard'
import { ChevronRightIcon } from '../components/Icons'
import { Markdown } from '../lib/markdown'
import { parseInline } from '../lib/inline'
import type { KiVurdering as KiVurderingData } from '../types'

// Many links stand close together here, so a thin underline marks them, not an icon each.
const LINKS = '[&_a]:underline [&_a]:decoration-current/40 [&_a]:underline-offset-3 [&_a_svg]:hidden'
const DARK_LINKS = `${LINKS} [&_a]:text-brand-200 [&_a:hover]:text-white`

function RowChevron({ open, className }: { open: boolean; className: string }) {
  return <ChevronRightIcon size={16} className={`ml-auto flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-90' : ''} ${className}`} />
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
          className="w-full flex items-center gap-2 px-4 py-3.5 text-left cursor-pointer hover:bg-slate-50 active:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:bg-slate-100"
        >
          <span className="text-sm font-semibold text-slate-800">{tittel}</span>
          <RowChevron open={open} className="text-slate-400" />
        </button>
      </h3>
      {open && (
        <div id={panelId} className={`px-4 pb-4 ${LINKS} [&_.markdown>:first-child]:mt-0 [&_.markdown>:last-child]:mb-0`}>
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
    <p className={`absolute inset-x-0 top-0 h-10 px-4 flex items-center text-sm font-semibold text-slate-900 ${BAND[farge]}`}>
      {children}
    </p>
  )
}

const FACE = 'flex flex-col px-4 pt-14 text-left'
const TITLE = 'text-base font-semibold leading-snug text-balance'

interface Section { tittel: string; punkter: string[]; lenke?: string; tillegg?: { tittel: string; punkter: string[] } }

// One row per section, one open at a time.
function CardBoxes({ id, sections, dark }: { id: string; sections: Section[]; dark?: boolean }) {
  const [open, setOpen] = useState<number | null>(null)

  return (
    <div className="-mx-4 mt-3">
      {sections.map((sec, i) => (
        <div key={sec.tittel} className={`border-t ${dark ? 'border-white/15' : 'border-slate-100'}`}>
          <button
            type="button"
            onClick={() => setOpen(o => (o === i ? null : i))}
            aria-expanded={open === i}
            aria-controls={`${id}-${i}`}
            className={`w-full min-h-12 px-4 flex items-center text-left text-sm font-semibold cursor-pointer transition-colors focus-visible:outline-none ${
              dark ? 'text-white hover:bg-white/5 focus-visible:bg-white/10' : 'text-brand-700 hover:bg-slate-50 focus-visible:bg-slate-100'
            }`}
          >
            {sec.tittel}
            <RowChevron open={open === i} className={dark ? 'text-brand-200' : 'text-slate-400'} />
          </button>
          {open === i && (
            <div id={`${id}-${i}`} className={`px-4 pb-4 text-sm leading-snug [&_ul]:space-y-1.5 [&_strong]:text-inherit ${dark ? `text-white ${DARK_LINKS}` : `text-slate-700 ${LINKS}`}`}>
              <BulletList items={sec.punkter.map(p => parseInline(p))} />
              {sec.tillegg && (
                <div className="mt-4">
                  <p className={`font-semibold ${dark ? 'text-brand-200' : ''}`}>{sec.tillegg.tittel}</p>
                  <BulletList className="mt-2" items={sec.tillegg.punkter.map(p => parseInline(p))} />
                </div>
              )}
              {sec.lenke && <p className={`mt-3 ${dark ? 'text-xs leading-relaxed text-brand-200' : ''}`}>{parseInline(sec.lenke)}</p>}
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
    <main className="flex-1 bg-slate-50 px-4 pt-4 pb-8">
      <div className="max-w-2xl mx-auto">
        <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-2 auto-rows-fr gap-3 has-[[aria-expanded=true]]:auto-rows-auto has-[[aria-expanded=true]]:items-start">
          {kort.map((k, i) => (
            <FlipFrame
              key={k.id}
              label={`Snu kort ${i + 1}, ${k.tittel}`}
              flipOnCardClick={false}
              className="min-h-(--ki-kort-h) flex flex-col [&>.flip-card-inner]:flex-1"
              frontClassName={`bg-white border border-slate-200 shadow-sm ${FACE}`}
              backClassName={`bg-brand-700 ${FACE}`}
              front={
                <>
                  <Band farge={k.farge}>{i + 1} · {k.tittel}</Band>
                  {/* Room for two lines keeps the rows level across the cards. */}
                  <div className="min-h-[calc(2*1rem*1.375+0.25rem+2*0.875rem*1.375)]">
                    <h3 className={`${TITLE} text-slate-800`}>{k.sporsmal}</h3>
                    <p className="mt-1 text-sm leading-snug text-slate-600">{k.oppsummering}</p>
                  </div>
                  <CardBoxes id={`ki-kort-${k.id}-forside`} sections={[{ tittel: k.etikett ?? 'Eksempler', punkter: k.eksempler, lenke: k.lenke }]} />
                </>
              }
              back={
                <>
                  <Band farge={k.farge}>{i + 1} · {k.tittel}</Band>
                  <h3 className={`${TITLE} min-h-[calc(2*1rem*1.375)] text-white`}>{k.svar}</h3>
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
          <h2 id="ki-vurdering-mer" className="px-1 mb-2 text-base font-semibold text-slate-800">Mer om vurderingen</h2>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
            {bokser.map(b => <ExpandRow key={b.id} {...b} />)}
          </div>
        </section>
      </div>
    </main>
  )
}
