import { use, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { fetchCourses, fetchVideos } from '../data/loader'
import { useMergedCourses, useMergedVideos } from '../auth/merge'
import { ExternalLinkIcon, GraduationCapIcon, VideoIcon } from '../components/Icons'
import { parseVideoSource } from '../data/video-source'
import type { SeOgHorBody } from '../types'

interface TileBodyProps extends SeOgHorBody {
  oppdatert?: string
  trailingIcon?: ReactNode
}

// YYYY-MM-DD to DD.MM.YY, without Date so no time zone can shift the day
function kortDato(iso: string) {
  const [y, m, d] = iso.split('-')
  return `${d}.${m}.${y.slice(2)}`
}

// Empty fields render nothing, so the JSON may hold placeholders. Flex column
// lets fotnote sit at the bottom (mt-auto) and align across a row.
function TileBody({ tittel, beskrivelse, kilde, oppdatert, fotnote, trailingIcon }: TileBodyProps) {
  if (!tittel && !beskrivelse && !kilde && !fotnote) return null
  return (
    <div className="px-3 py-2.5 flex flex-col flex-1">
      {tittel && (
        <p className="text-sm font-medium text-slate-800 leading-snug flex items-start gap-1.5">
          <span>{tittel}</span>
          {trailingIcon}
        </p>
      )}
      {beskrivelse && (
        <p className="text-xs text-slate-500 mt-1.5 leading-snug">{beskrivelse}</p>
      )}
      {kilde && (
        <p className="text-xs text-slate-500 mt-2 leading-snug">Kilde: {kilde}</p>
      )}
      {oppdatert && (
        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">Sist oppdatert {kortDato(oppdatert)}</p>
      )}
      {fotnote && (
        <p className="text-[11px] text-slate-500 mt-3 pt-1 border-t border-slate-100 leading-snug">{fotnote}</p>
      )}
    </div>
  )
}

export function SeOgHor() {
  const publicVideos = use(fetchVideos())
  const publicCourses = use(fetchCourses())
  const videos = useMergedVideos(publicVideos)
  const courses = useMergedCourses(publicCourses)
    .toSorted((a, b) => (b.oppdatert ?? '').localeCompare(a.oppdatert ?? ''))
  const base = import.meta.env.BASE_URL

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <main className="flex-1 px-4 pt-4 pb-8 max-w-2xl mx-auto w-full">
        <section aria-labelledby="se-og-hor-kurs" className="mb-8">
          <h2 id="se-og-hor-kurs" className="text-base font-semibold text-slate-800 mb-3">Kursinnhold</h2>
          {courses.length === 0 ? (
            <p className="text-sm text-slate-500">Ingen kurs ennå</p>
          ) : (
            <div className="flex flex-col gap-3">
              {courses.map(c => {
                const thumbnailSrc = c.thumbnail ? `${base}${c.thumbnail}` : null

                return (
                  <a
                    key={c.id}
                    href={c.lenke}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="group relative flex bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md active:scale-[0.99] transition-all"
                  >
                    <div className="relative ml-3 mt-3 w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-lg overflow-hidden bg-slate-100">
                      {thumbnailSrc ? (
                        <img
                          src={thumbnailSrc}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                          <GraduationCapIcon size={28} />
                        </div>
                      )}
                    </div>
                    <TileBody
                      tittel={c.tittel}
                      beskrivelse={c.beskrivelse}
                      kilde={c.kilde}
                      oppdatert={c.oppdatert}
                      fotnote={c.fotnote}
                      trailingIcon={<>
                        <ExternalLinkIcon size={12} className="text-slate-400 shrink-0 mt-1" />
                        <span className="sr-only"> (åpnes i ny fane)</span>
                      </>}
                    />
                  </a>
                )
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="se-og-hor-videoer">
          <h2 id="se-og-hor-videoer" className="text-base font-semibold text-slate-800 mb-3">Videoer</h2>
          {videos.length === 0 ? (
            <p className="text-sm text-slate-500">Ingen videoer ennå</p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {videos.map(v => {
                const thumbnailSrc = v.thumbnail ? `${base}${v.thumbnail}` : null
                const showPlayOverlay = parseVideoSource(v.fil, base).type === 'file'

                return (
                  <Link
                    key={v.id}
                    to={`/se-og-hor/videoer/${v.id}`}
                    className="group flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md active:scale-[0.99] transition-all"
                    aria-label={v.tittel ? `Spill av ${v.tittel}` : 'Spill av video'}
                  >
                    <div className="relative aspect-video bg-slate-100">
                      {thumbnailSrc ? (
                        <img
                          src={thumbnailSrc}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                          <VideoIcon size={36} />
                        </div>
                      )}
                      {showPlayOverlay && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-10 h-10 rounded-full bg-black/60 group-hover:bg-black/75 backdrop-blur-sm flex items-center justify-center transition-colors">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="white" aria-hidden="true">
                              <polygon points="6 4 20 12 6 20 6 4" />
                            </svg>
                          </div>
                        </div>
                      )}
                    </div>
                    <TileBody
                      tittel={v.tittel}
                      beskrivelse={v.beskrivelse}
                      kilde={v.kilde}
                      fotnote={v.fotnote}
                    />
                  </Link>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
