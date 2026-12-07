import { use, useLayoutEffect, useRef, useState } from 'react'
import { fetchKiVurdering } from '../data/loader'
import { FlipFrame } from '../components/FlipCard'
import { ExpandIcon } from '../components/Icons'
import { Markdown } from '../lib/markdown'
import { parseInline } from '../lib/inline'
import type { KiVurdering as KiVurderingData } from '../types'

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
          className="w-full flex items-center gap-1.5 px-4 py-3.5 text-left hover:bg-slate-50 active:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:bg-slate-100"
        >
          <ExpandIcon open={open} className="text-slate-400 flex-shrink-0" />
          <span className="text-sm font-semibold text-brand-700">{tittel}</span>
        </button>
      </h3>
      {open && (
        <div id={panelId} className="px-4 py-1 [&_.markdown>:first-child]:mt-1 [&_.markdown>:last-child]:mb-3">
          <Markdown source={tekst} />
        </div>
      )}
    </div>
  )
}

const DARK_LINKS = '[&_a]:text-sky-300 [&_a:hover]:text-white [&_a_svg]:hidden'

const LABEL = 'text-[0.65rem] font-semibold uppercase tracking-wider'

const STRIPE: Record<KiVurderingData['kort'][number]['farge'], string> = {
  rod: 'bg-red-600',
  oransje: 'bg-orange-500',
  gul: 'bg-yellow-400',
  gronn: 'bg-green-600',
}

function Stripe({ farge }: { farge: KiVurderingData['kort'][number]['farge'] }) {
  return <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-2 ${STRIPE[farge]}`} />
}

interface Section { tittel: string; punkter: string[]; lenke?: string; tillegg?: { tittel: string; punkter: string[] } }

// Sections share one row of toggles, so a back face with two boxes stays as tall as a face with one.
function CardBoxes({ id, sections, dark }: { id: string; sections: Section[]; dark?: boolean }) {
  const [open, setOpen] = useState<number | null>(null)
  const shown = open === null ? null : sections[open]

  return (
    <div className={`mt-4 border-t ${dark ? 'border-white/15' : 'border-slate-200'}`}>
      <div className="flex gap-5 pt-1">
        {sections.map((sec, i) => (
          <button
            key={sec.tittel}
            type="button"
            onClick={() => setOpen(o => (o === i ? null : i))}
            aria-expanded={open === i}
            aria-controls={`${id}-${i}`}
            className={`min-h-10 -mx-1.5 px-1.5 flex items-center gap-1.5 rounded text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none ${
              dark ? 'text-white hover:text-brand-100 focus-visible:bg-white/10' : 'text-brand-700 hover:text-brand-500 focus-visible:bg-slate-100'
            }`}
          >
            <ExpandIcon open={open === i} className={dark ? 'text-brand-200' : 'text-slate-400'} />
            {sec.tittel}
          </button>
        ))}
      </div>
      {shown && (
        <div id={`${id}-${open}`} className={`pb-1 text-xs leading-snug ${dark ? `text-white ${DARK_LINKS}` : 'text-slate-600'}`}>
          <ul className="list-disc pl-4 space-y-1.5">
            {shown.punkter.map(p => <li key={p}>{parseInline(p)}</li>)}
          </ul>
          {shown.lenke && <p className="mt-2">{parseInline(shown.lenke)}</p>}
          {shown.tillegg && (
            <div className={`mt-3 pt-2 border-t ${dark ? 'border-white/15' : 'border-slate-200'}`}>
              <p className={`${LABEL} ${dark ? 'text-brand-200' : 'text-slate-500'}`}>{shown.tillegg.tittel}</p>
              <ul className="mt-1.5 list-disc pl-4 space-y-1.5">
                {shown.tillegg.punkter.map(p => <li key={p}>{parseInline(p)}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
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
              frontClassName="bg-white border border-slate-200 shadow-sm flex flex-col px-3.5 pt-6 pb-4 text-left"
              backClassName="bg-brand-700 flex flex-col px-3.5 pt-6 pb-4 text-left"
              front={
                <>
                  <Stripe farge={k.farge} />
                  <p className={`${LABEL} text-brand-400`}>{i + 1} · {k.tittel}</p>
                  {/* Room for a two-line question keeps the example boxes level across a two-column row. */}
                  <div className="mt-1 md:min-h-[calc(2*0.9375rem*1.375+0.25rem+0.75rem*1.375)]">
                    <h3 className="text-[0.9375rem] font-semibold text-slate-800 leading-snug">{k.sporsmal}</h3>
                    <p className="mt-1 text-xs text-slate-600 leading-snug">{k.oppsummering}</p>
                  </div>
                  <CardBoxes id={`ki-kort-${k.id}-forside`} sections={[{ tittel: k.etikett ?? 'Eksempler', punkter: k.eksempler, lenke: k.lenke }]} />
                </>
              }
              back={
                <>
                  <Stripe farge={k.farge} />
                  <p className={`${LABEL} text-brand-200`}>{i + 1} · {k.tittel}</p>
                  <h3 className="mt-1 text-[0.9375rem] font-semibold text-white leading-snug">{k.svar}</h3>
                  <CardBoxes
                    id={`ki-kort-${k.id}-bakside`}
                    sections={[
                      { tittel: 'Regler og unntak', punkter: k.regler },
                      { tittel: 'Tiltak', punkter: k.tiltak ?? [], ...(k.tiltakUnntak && { tillegg: { tittel: 'Hvis unntaket gjelder', punkter: k.tiltakUnntak } }) },
                    ].filter(sec => sec.punkter.length > 0)}
                    dark
                  />
                  <p className={`mt-auto pt-4 text-[0.65rem] leading-relaxed text-brand-200 ${DARK_LINKS}`}>{parseInline(k.kilde)}</p>
                </>
              }
            />
          ))}
        </div>

        {/* Background after the cards, so the cards are the first thing on a phone screen. */}
        <section aria-labelledby="ki-vurdering-mer" className="mt-6">
          <h2 id="ki-vurdering-mer" className={`${LABEL} text-slate-500 px-1 mb-2`}>Mer om vurderingen</h2>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
            {bokser.map(b => <ExpandRow key={b.id} {...b} />)}
          </div>
        </section>
      </div>
    </main>
  )
}
