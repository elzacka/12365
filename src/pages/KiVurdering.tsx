import { use, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { fetchKiVurdering } from '../data/loader'
import { BulletList } from '../components/BulletList'
import { FlipFrame } from '../components/FlipCard'
import { ExpandIcon } from '../components/Icons'
import { Markdown } from '../lib/markdown'
import { parseInline } from '../lib/inline'
import type { KiVurdering as KiVurderingData } from '../types'

const LINKS = '[&_a]:underline [&_a]:underline-offset-3 [&_a_svg]:hidden'
const LIGHT_LINKS = `${LINKS} [&_a]:text-slate-700 [&_a:hover]:text-slate-900`
const DARK_LINKS = `${LINKS} [&_a]:text-peach [&_a:hover]:text-white`

// On a wide screen the first subheading starts the right-hand column.
const ROW_TEXT = `${LIGHT_LINKS} [&_:is(p,ul,ol)]:text-slate-800 [&_sup]:text-slate-700 [&_:is(ul,ol)]:space-y-2 [&_li]:break-inside-avoid
  [&_h4]:mt-8 [&_h4]:normal-case [&_h4]:tracking-normal [&_h4]:text-base
  [&_.markdown>:first-child]:mt-0 [&_.markdown>:last-child]:mb-0
  lg:columns-2 lg:gap-22 lg:[&_:is(p:not(.text-xs),ul,ol)]:text-base lg:[&_h4]:text-lg lg:[&_h4:first-of-type]:mt-0 lg:[&_h4:first-of-type]:break-before-column`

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
          className="w-full flex items-center gap-2.5 py-4 lg:py-5 text-left cursor-pointer text-slate-800 hover:text-slate-600 transition-colors focus-visible:outline-none focus-visible:bg-sand-100"
        >
          <ExpandIcon open={open} className="flex-shrink-0" />
          <span className="text-base lg:text-xl font-semibold">{tittel}</span>
        </button>
      </h3>
      {open && (
        <div id={panelId} className={`pt-1 pb-8 lg:pb-12 ${ROW_TEXT}`}>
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
    <p className={`absolute inset-x-0 top-0 h-12 lg:h-14 px-5 lg:px-8 flex items-center lg:text-lg font-semibold text-slate-900 ${BAND[farge]}`}>
      {children}
    </p>
  )
}

const FACE = 'rounded-none flex flex-col px-5 lg:px-8 pt-18 lg:pt-22 pb-5 lg:pb-7 text-left'
const TITLE = 'text-xl lg:text-2xl leading-snug text-balance'

interface Section { tittel: string; punkter: string[]; lenke?: string; tillegg?: { tittel: string; punkter: string[] } }

// Sections share one row of toggles, so a back face with two boxes stays as tall as a face with one.
function CardBoxes({ id, sections, dark }: { id: string; sections: Section[]; dark?: boolean }) {
  const [open, setOpen] = useState<number | null>(null)
  const shown = open === null ? null : sections[open]

  return (
    <div className="mt-4 lg:mt-6">
      <div className="flex flex-wrap gap-x-6">
        {sections.map((sec, i) => (
          <button
            key={sec.tittel}
            type="button"
            onClick={() => setOpen(o => (o === i ? null : i))}
            aria-expanded={open === i}
            aria-controls={`${id}-${i}`}
            className={`min-h-11 -mx-2 px-2 flex items-center gap-2 text-sm lg:text-base font-semibold whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none ${
              dark ? 'text-white hover:text-peach focus-visible:bg-white/10' : 'text-slate-700 hover:text-slate-900 focus-visible:bg-sand-200'
            }`}
          >
            <ExpandIcon open={open === i} />
            {sec.tittel}
          </button>
        ))}
      </div>
      {shown && (
        <div id={`${id}-${open}`} className={`py-2 text-sm lg:text-base [&_ul]:space-y-2 [&_strong]:text-inherit ${dark ? `text-white ${DARK_LINKS}` : `text-slate-800 ${LIGHT_LINKS}`}`}>
          <BulletList items={shown.punkter.map(p => parseInline(p))} />
          {shown.lenke && <p className="mt-4">{parseInline(shown.lenke)}</p>}
          {shown.tillegg && (
            <div className="mt-6">
              <p className={`font-semibold ${dark ? 'text-peach' : ''}`}>{shown.tillegg.tittel}</p>
              <BulletList className="mt-2" items={shown.tillegg.punkter.map(p => parseInline(p))} />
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
      // Measured without the last height, so the cards also shrink when the screen gets wider.
      grid.style.removeProperty('--ki-kort-h')
      grid.style.setProperty('--ki-kort-h', `${(grid.firstElementChild as HTMLElement).offsetHeight}px`)
    })
    ro.observe(grid)
    return () => ro.disconnect()
  }, [])

  return (
    <main className="flex-1 bg-sand-50 px-4 lg:px-12 pt-4 lg:pt-10 pb-8 lg:pb-16">
      <div className="max-w-[100rem] mx-auto">
        <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-2 auto-rows-fr gap-4 lg:gap-6 has-[[aria-expanded=true]]:auto-rows-auto has-[[aria-expanded=true]]:items-start">
          {kort.map((k, i) => (
            <FlipFrame
              key={k.id}
              label={`Snu kort ${i + 1}, ${k.tittel}`}
              flipOnCardClick={false}
              className="min-h-(--ki-kort-h) flex flex-col [&>.flip-card-inner]:flex-1"
              frontClassName={`bg-sand-100 ${FACE}`}
              backClassName={`bg-charcoal ${FACE}`}
              front={
                <>
                  <Band farge={k.farge}>{i + 1} · {k.tittel}</Band>
                  {/* Room for a two-line question keeps the example boxes level across a two-column row. */}
                  <div className="md:min-h-[calc(2*1.25rem*1.375+0.5rem+1.25rem)] lg:min-h-[calc(2*1.5rem*1.375+0.5rem+1.5rem)]">
                    <h3 className={`${TITLE} text-slate-800`}>{k.sporsmal}</h3>
                    <p className="mt-2 text-sm lg:text-base text-slate-600">{k.oppsummering}</p>
                  </div>
                  <CardBoxes id={`ki-kort-${k.id}-forside`} sections={[{ tittel: k.etikett ?? 'Eksempler', punkter: k.eksempler, lenke: k.lenke }]} />
                </>
              }
              back={
                <>
                  <Band farge={k.farge}>{i + 1} · {k.tittel}</Band>
                  <h3 className={`${TITLE} text-white`}>{k.svar}</h3>
                  <CardBoxes
                    id={`ki-kort-${k.id}-bakside`}
                    sections={[
                      { tittel: 'Regler og unntak', punkter: k.regler },
                      { tittel: 'Tiltak', punkter: k.tiltak ?? [], ...(k.tiltakUnntak && { tillegg: { tittel: 'Hvis unntaket gjelder', punkter: k.tiltakUnntak } }) },
                    ].filter(sec => sec.punkter.length > 0)}
                    dark
                  />
                  <p className={`mt-auto pt-6 text-xs lg:text-sm text-sand-300 ${DARK_LINKS}`}>{parseInline(k.kilde)}</p>
                </>
              }
            />
          ))}
        </div>

        {/* Background after the cards, so the cards are the first thing on a phone screen. */}
        <section aria-labelledby="ki-vurdering-mer" className="mt-10 lg:mt-16">
          <h2 id="ki-vurdering-mer" className="mb-4 text-xl lg:text-3xl text-slate-700">Mer om vurderingen</h2>
          <div className="border-y border-sand-300 divide-y divide-sand-300">
            {bokser.map(b => <ExpandRow key={b.id} {...b} />)}
          </div>
        </section>
      </div>
    </main>
  )
}
