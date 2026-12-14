import { useEffect, useState } from 'react'
import type { AppLink } from '@/data/appNav'

/*
 * Named effect: Notch slide, bottom tabs (after NotchNav in the header). The bar dips around the current
 * tab and its icon sits in a raised circle in the dip. Every page load is a fresh page (no router), so
 * the last tab is remembered and the circle slides over from it.
 */

const LAST_TAB_KEY = 'wellora-last-tab'

// Drawn around x = 0 and run far past both sides, so moving it never shows an end.
const NOTCH_EDGE = 'M -2000 0.5 H -42 C -34 0.5 -30 3 -29.5 9 A 30 30 0 0 0 29.5 9 C 30 3 34 0.5 42 0.5 H 2000'

function lastTab(count: number) {
  const saved = sessionStorage.getItem(LAST_TAB_KEY)
  const index = saved === null ? -1 : Number(saved)
  return index >= 0 && index < count ? index : null
}

type Props = { items: AppLink[]; current: number; className?: string }

/** `current` is -1 on pages outside the tabs: the bar stays flat. */
export default function TabBar({ items, current, className = '' }: Props) {
  const [at, setAt] = useState(() => lastTab(items.length) ?? current)
  const active = items[current]

  useEffect(() => {
    if (current < 0) return
    sessionStorage.setItem(LAST_TAB_KEY, String(current))
    // Wait for the old position to be painted, or there is nothing to slide from.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setAt(current))
    })
    return () => cancelAnimationFrame(frame)
  }, [current])

  return (
    <nav aria-label="Main" className={`fixed inset-x-0 bottom-0 overflow-x-clip pb-[env(safe-area-inset-bottom)] ${className}`}>
      {active ? (
        <div
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 h-full transition-transform duration-[380ms] ease-out"
          style={{ width: `${100 / items.length}%`, transform: `translateX(${at * 100}%)` }}
        >
          <svg className="absolute left-1/2 top-0 overflow-visible" width="1" height="1">
            <path d={`${NOTCH_EDGE} V 200 H -2000 Z`} fill="var(--card)" />
            <path d={NOTCH_EDGE} fill="none" stroke="var(--border)" />
          </svg>
          <span className="raised absolute -top-5 left-1/2 grid size-12 -translate-x-1/2 place-items-center rounded-full text-brand-foreground">
            <active.icon size={22} />
          </span>
        </div>
      ) : (
        <div aria-hidden className="absolute inset-0 border-t border-border bg-card" />
      )}

      <ul className="relative grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map(({ label, href, icon: LinkIcon }, i) => {
          const on = i === current
          return (
            <li key={href}>
              <a href={href} aria-current={on ? 'page' : undefined} className={`flex h-16 flex-col items-center justify-center gap-1 text-caption ${on ? 'font-medium text-link' : 'text-muted-foreground'}`}>
                {/* The current icon is in the circle; its space stays so every label sits level. */}
                <LinkIcon size={22} weight="light" aria-hidden className={on ? 'invisible' : ''} />
                {label}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
