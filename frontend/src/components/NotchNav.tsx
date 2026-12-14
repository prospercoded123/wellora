import { useCallback, useLayoutEffect, useRef, useState } from 'react'

export type NavItem = { label: string; href: string }

/*
 * Named effect: Notch slide.
 * The bar is one SVG path. The active item rises out of the bar inside a blue pill (white text, 7.29:1),
 * Both use the Raised treatment: the bar has a soft white-to-muted gradient and a small drop shadow,
 * the pill is `.raised`.
 * and the bar opens a rounded notch around it. On click the notch and pill slide
 * to the new item (380ms, ease-out). Instant under prefers-reduced-motion.
 */

const BAR_H = 52 // bar height
const PILL_H = 38
const GAP = 3 // space between pill and notch edge
const FILLET = 7 // rounding where the notch meets the bar top
const RAISE = 10 // active label moves up by this much
const PILL_EXTRA = 8 // the active pill is this much wider than its label's link
const LIFT = RAISE + PILL_H / 2 - BAR_H / 2 // how far the pill pokes above the bar (4px)

type Notch = { cx: number; w: number }

function barPath(width: number, n: Notch | null) {
  const top = LIFT
  const bottom = LIFT + BAR_H
  const r = BAR_H / 2
  if (!n) {
    return (
      `M ${r} ${top} L ${width - r} ${top} A ${r} ${r} 0 0 1 ${width - r} ${bottom} ` +
      `L ${r} ${bottom} A ${r} ${r} 0 0 1 ${r} ${top} Z`
    )
  }
  const R = PILL_H / 2 + GAP
  const nb = PILL_H + GAP // notch floor
  const x0 = n.cx - n.w / 2 - GAP
  const x1 = n.cx + n.w / 2 + GAP
  // Where a notch wall meets a rounded end of the bar (dx = distance from the end's centre).
  const capY = (dx: number) => top + r - Math.sqrt(Math.max(0, r * r - dx * dx))
  // Near an end, the notch cuts into the rounded end, as in the owner's reference.
  const leftCut = x0 - FILLET < r
  const rightCut = x1 + FILLET > width - r
  let d = leftCut
    ? `M ${x0} ${capY(r - x0)} `
    : `M ${r} ${top} L ${x0 - FILLET} ${top} Q ${x0} ${top} ${x0} ${top + FILLET} `
  d +=
    `L ${x0} ${nb - R} A ${R} ${R} 0 0 0 ${x0 + R} ${nb} ` +
    `L ${x1 - R} ${nb} A ${R} ${R} 0 0 0 ${x1} ${nb - R} `
  d += rightCut
    ? `L ${x1} ${capY(x1 - (width - r))} `
    : `L ${x1} ${top + FILLET} Q ${x1} ${top} ${x1 + FILLET} ${top} L ${width - r} ${top} `
  d += `A ${r} ${r} 0 0 1 ${width - r} ${bottom} L ${r} ${bottom} `
  d += leftCut ? `A ${r} ${r} 0 0 1 ${x0} ${capY(r - x0)} Z` : `A ${r} ${r} 0 0 1 ${r} ${top} Z`
  return d
}

const ease = (t: number) => 1 - Math.pow(1 - t, 3)

export default function NotchNav({ items, initial = 0 }: { items: NavItem[]; initial?: number }) {
  const [active, setActive] = useState(initial)
  const wrapRef = useRef<HTMLDivElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const current = useRef<Notch | null>(null)
  const width = useRef(0)
  const raf = useRef(0)
  const activeRef = useRef(active)
  activeRef.current = active

  const draw = useCallback((n: Notch) => {
    current.current = n
    pathRef.current?.setAttribute('d', barPath(width.current, n))
    const pill = pillRef.current
    if (pill) {
      pill.style.width = `${n.w}px`
      pill.style.transform = `translateX(${n.cx - n.w / 2}px)`
    }
  }, [])

  const target = useCallback((index: number): Notch | null => {
    const link = linkRefs.current[index]
    const wrap = wrapRef.current
    if (!link || !wrap) return null
    const a = link.getBoundingClientRect()
    const b = wrap.getBoundingClientRect()
    return { cx: a.left - b.left + a.width / 2, w: a.width + PILL_EXTRA }
  }, [])

  const moveTo = useCallback(
    (index: number, animate: boolean) => {
      const to = target(index)
      // No current item: draw the plain bar and hide the pill.
      if (pillRef.current) pillRef.current.hidden = !to
      if (!to) {
        pathRef.current?.setAttribute('d', barPath(width.current, null))
        return
      }
      cancelAnimationFrame(raf.current)
      const from = current.current
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!animate || !from || reduce) {
        draw(to)
        return
      }
      const start = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / 380)
        const k = ease(t)
        draw({ cx: from.cx + (to.cx - from.cx) * k, w: from.w + (to.w - from.w) * k })
        if (t < 1) raf.current = requestAnimationFrame(step)
      }
      raf.current = requestAnimationFrame(step)
    },
    [draw, target],
  )

  // Size the bar and keep the notch under the active item on resize and font load.
  useLayoutEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const fit = () => {
      width.current = wrap.clientWidth
      wrap.querySelector('svg')?.setAttribute('viewBox', `0 0 ${width.current} ${LIFT + BAR_H}`)
      moveTo(activeRef.current, false)
    }
    const ro = new ResizeObserver(fit)
    ro.observe(wrap)
    document.fonts?.ready.then(fit)
    fit()
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf.current)
    }
  }, [moveTo])

  const select = (index: number) => {
    setActive(index)
    moveTo(index, true)
  }

  return (
    <nav aria-label="Main" className="w-fit">
      <div ref={wrapRef} className="relative" style={{ height: LIFT + BAR_H }}>
        <svg
          className="absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_2px_6px_rgb(0_0_0/0.25)]"
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="notch-bar-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: 'var(--on-ink)' }} />
              <stop offset="100%" style={{ stopColor: 'color-mix(in srgb, var(--on-ink), var(--on-ink-muted) 20%)' }} />
            </linearGradient>
          </defs>
          <path ref={pathRef} fill="url(#notch-bar-fill)" />
        </svg>
        <span
          ref={pillRef}
          aria-hidden="true"
          className="raised absolute left-0 top-0 rounded-full"
          style={{ height: PILL_H }}
        />
        <ul className="relative flex h-full items-end gap-2 px-5" style={{ paddingTop: LIFT }}>
          {items.map((item, i) => (
            <li key={item.href} className="flex" style={{ height: BAR_H }}>
              <a
                ref={el => {
                  linkRefs.current[i] = el
                }}
                href={item.href}
                aria-current={i === active ? 'page' : undefined}
                onClick={() => select(i)}
                className={[
                  'flex items-center self-center whitespace-nowrap rounded-full px-3 text-[15px] font-medium min-[1150px]:px-4',
                  'transition-[transform,color] duration-[380ms] ease-out',
                  i === active ? 'text-brand-foreground' : 'text-ink hover:text-brand',
                ].join(' ')}
                style={{
                  height: PILL_H,
                  transform: i === active ? `translateY(-${RAISE}px)` : undefined,
                }}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
