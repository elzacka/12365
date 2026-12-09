import type { ReactNode } from 'react'

export function BulletDot() {
  return (
    <span
      aria-hidden="true"
      className="flex-shrink-0 mt-[0.54em] w-1 h-1 rounded-full bg-current"
    />
  )
}

// The one bullet list of the app: solid dot in the text colour, tight rows.
export function BulletList({ items, className = '' }: { items: ReactNode[]; className?: string }) {
  return (
    <ul className={`space-y-0.5 list-none pl-0 leading-snug ${className}`}>
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5">
          <BulletDot />
          <span className="flex-1 min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  )
}
