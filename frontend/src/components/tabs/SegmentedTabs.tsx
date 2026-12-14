import { useLayoutEffect, useRef, type KeyboardEvent } from 'react'

/*
 * Segmented tabs: a pill track with a blue raised pill that slides to the chosen tab
 * (named effect: Tab slide). Real tabs for screen readers; arrow keys, Home and End move between them.
 * Pair each tab with a panel: id `${idPrefix}-panel-${option.id}`, aria-labelledby `${idPrefix}-tab-${option.id}`.
 */

export type TabOption<T extends string> = { id: T; label: string }

type SegmentedTabsProps<T extends string> = {
  label: string
  idPrefix: string
  options: TabOption<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}

export const tabId = (prefix: string, id: string) => `${prefix}-tab-${id}`
export const panelId = (prefix: string, id: string) => `${prefix}-panel-${id}`

export default function SegmentedTabs<T extends string>({ label, idPrefix, options, value, onChange, className = '' }: SegmentedTabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)

  // Slide the pill under the chosen tab; follow font loads and resizes.
  useLayoutEffect(() => {
    const list = listRef.current
    const pill = pillRef.current
    if (!list || !pill) return
    const place = () => {
      const tab = list.querySelector<HTMLElement>('[aria-selected="true"]')
      if (!tab) return
      pill.style.width = `${tab.offsetWidth}px`
      pill.style.transform = `translateX(${tab.offsetLeft}px)`
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(list)
    return () => observer.disconnect()
  }, [value])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = options.findIndex(o => o.id === value)
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: options.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    const option = options[(next + options.length) % options.length]
    onChange(option.id)
    document.getElementById(tabId(idPrefix, option.id))?.focus()
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`relative inline-flex rounded-btn bg-foreground/[0.06] p-1 ring-1 ring-foreground/10 ${className}`}
    >
      <span
        ref={pillRef}
        aria-hidden="true"
        className="raised absolute bottom-1 left-0 top-1 rounded-btn transition-[transform,width] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
      />
      {options.map(option => {
        const selected = option.id === value
        return (
          <button
            key={option.id}
            id={tabId(idPrefix, option.id)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId(idPrefix, option.id)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.id)}
            className={`relative h-10 rounded-btn px-5 text-[15px] font-medium transition-colors duration-200 ${
              selected ? 'text-brand-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
