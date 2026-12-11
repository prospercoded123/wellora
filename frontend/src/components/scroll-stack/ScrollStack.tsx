import {
  Children,
  Fragment,
  isValidElement,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from 'react'

/*
 * ScrollStack (adapted from React Bits ScrollStack). Named effect: Stack scroll.
 * Cards pin one below the other as the page scrolls; each covered card shrinks and dims a little.
 * Changes from the original: page scroll only, no wheel smoothing or snapping (the page scrolls
 * as normal), it reports which card is on top, and `ref.scrollToItem(i)` glides the page until
 * card i lands on the stack. Under reduced motion the cards don't pin:
 * they sit in a plain column.
 */

export interface ScrollStackItemProps {
  children?: ReactNode
  itemClassName?: string
  style?: CSSProperties
}

export interface ScrollStackProps {
  children?: ReactNode
  className?: string
  /** Gap between cards before they stack, in px. */
  itemDistance?: number
  /** How far each card rests below the one before it, in px. */
  itemStackDistance?: number
  /** Where the stack pins, from the top of the viewport: px or a % string. */
  stackPosition?: number | string
  /** How much a card shrinks for each card on top of it. */
  itemScale?: number
  /** The smallest a covered card can shrink to. */
  baseScale?: number
  /** How much a card darkens for each card on top of it, 0 to 1. */
  dimAmount?: number
  /** Scroll, in px, the finished stack stays pinned before it moves on. */
  holdDistance?: number
  /** Called with the index of the card on top whenever it changes. */
  onActiveChange?: (index: number) => void
  ref?: Ref<ScrollStackHandle>
}

export interface ScrollStackHandle {
  /** Smoothly scroll the page until card `index` sits on the stack. */
  scrollToItem: (index: number) => void
}

type StackSettings = Required<Omit<ScrollStackProps, 'children' | 'className' | 'onActiveChange' | 'ref'>> &
  Pick<ScrollStackProps, 'onActiveChange'>

const resolveOffset = (value: number | string, size: number) => {
  if (typeof value === 'number') return value
  const text = String(value).trim()
  if (text.endsWith('%')) return (parseFloat(text) / 100) * size
  return parseFloat(text) || 0
}

const toLength = (value: number | string) => (typeof value === 'number' ? `${value}px` : value)

export const ScrollStackItem = ({ children, itemClassName = '', style }: ScrollStackItemProps) => (
  <div className={`relative box-border w-full origin-top will-change-transform ${itemClassName}`} style={style}>
    {children}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] bg-black opacity-[var(--scroll-stack-dim,0)]"
    />
  </div>
)

const ScrollStack = ({
  children,
  className = '',
  itemDistance = 100,
  itemStackDistance = 24,
  stackPosition = '15%',
  itemScale = 0.05,
  baseScale = 0.8,
  dimAmount = 0.2,
  holdDistance = 200,
  onActiveChange,
  ref,
}: ScrollStackProps) => {
  const innerRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const settingsRef = useRef<StackSettings | null>(null)
  const scheduleRef = useRef<(() => void) | null>(null)
  const items = Children.toArray(children)

  useImperativeHandle(ref, () => ({
    scrollToItem(index) {
      const inner = innerRef.current
      const settings = settingsRef.current
      const slot = inner?.querySelectorAll<HTMLElement>('[data-stack-slot]')[index]
      if (!slot || !settings) return
      // Where the card sits in the flow, measured with pinning off for one synchronous read.
      slot.style.position = 'static'
      const flowTop = slot.getBoundingClientRect().top + window.scrollY
      slot.style.position = ''
      const pin = resolveOffset(settings.stackPosition, window.innerHeight) + index * settings.itemStackDistance
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollTo({ top: flowTop - pin, behavior: reduce ? 'auto' : 'smooth' })
    },
  }))

  useLayoutEffect(() => {
    settingsRef.current = {
      itemDistance,
      itemStackDistance,
      stackPosition,
      itemScale,
      baseScale,
      dimAmount,
      holdDistance,
      onActiveChange,
    }
    scheduleRef.current?.()
  })

  useLayoutEffect(() => {
    const inner = innerRef.current
    const end = endRef.current
    if (!inner || !end) return undefined

    const cache = new Map<string, string | number>()
    let frame = 0
    let active = -1

    const write = <T extends string | number>(key: string, value: T, apply: (value: T) => void) => {
      if (cache.get(key) === value) return
      cache.set(key, value)
      apply(value)
    }

    const update = () => {
      frame = 0
      const settings = settingsRef.current
      const slots = (Array.from(inner.children) as HTMLElement[]).filter(child => child.hasAttribute('data-stack-slot'))
      if (!settings || !slots.length) return

      const stackTop = resolveOffset(settings.stackPosition, window.innerHeight)
      const offset = settings.itemStackDistance
      const heights = slots.map(slot => slot.offsetHeight)
      const tops = slots.map(slot => slot.getBoundingClientRect().top)

      write('endHeight', settings.holdDistance, value => {
        end.style.height = `${value}px`
      })

      // How far each card is covered by the ones after it, and which card is on top.
      const depths = slots.map(() => 0)
      let top = 0
      for (let j = 1; j < slots.length; j++) {
        const pinBefore = stackTop + (j - 1) * offset
        const start = pinBefore + heights[j - 1]
        const span = Math.max(1, start - pinBefore - offset)
        const cover = Math.min(1, Math.max(0, (start - tops[j]) / span))
        for (let i = 0; i < j; i++) depths[i] += cover
        if (cover >= 0.5) top = j
      }

      const dimStep = Math.min(Math.max(settings.dimAmount, 0), 1)
      slots.forEach((slot, i) => {
        const card = slot.firstElementChild as HTMLElement | null
        if (!card) return
        const depth = depths[i]
        const scale = Math.max(Math.min(settings.baseScale, 1), 1 - depth * settings.itemScale)
        const dim = 1 - Math.pow(1 - dimStep, depth)
        write(`transform${i}`, depth < 0.0005 ? '' : `scale(${scale.toFixed(4)})`, value => {
          card.style.transform = value
        })
        write(`dim${i}`, dim.toFixed(3), value => {
          card.style.setProperty('--scroll-stack-dim', value)
        })
      })

      if (top !== active) {
        active = top
        settings.onActiveChange?.(top)
      }
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    const observer = new ResizeObserver(schedule)
    observer.observe(inner)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    scheduleRef.current = schedule
    update()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      scheduleRef.current = null
    }
  }, [])

  return (
    <div className={`relative w-full ${className}`}>
      <div ref={innerRef} className="relative">
        {items.map((child, index) => {
          const gap = itemDistance - (items.length - index) * itemStackDistance
          return (
            <Fragment key={isValidElement(child) ? (child.key ?? index) : index}>
              {index > 0 && <div aria-hidden="true" style={{ height: Math.max(0, gap), marginTop: Math.min(0, gap) }} />}
              <div
                data-stack-slot=""
                className="sticky motion-reduce:static"
                style={{
                  top: `calc(${toLength(stackPosition)} + ${index * itemStackDistance}px)`,
                  marginBottom: (items.length - 1 - index) * itemStackDistance,
                  zIndex: index + 1,
                }}
              >
                {child}
              </div>
            </Fragment>
          )
        })}
        <div ref={endRef} aria-hidden="true" />
      </div>
    </div>
  )
}

export default ScrollStack
