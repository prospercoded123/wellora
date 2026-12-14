import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

type PopoverProps = {
  /** The box it opens from: a button's rect, or a point for a right-click menu. */
  anchor: DOMRect
  onClose: () => void
  label: string
  children: ReactNode
  width?: number
}

const EDGE = 12
const GAP = 8

/**
 * A floating panel beside its anchor, kept inside the window (above the anchor when there is no room below).
 * Closes on Escape, a press outside, resize or page scroll, and gives focus back.
 */
export default function Popover({ anchor, onClose, label, children, width = 320 }: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState<{ left: number; top: number } | null>(null)

  useLayoutEffect(() => {
    const height = ref.current?.offsetHeight ?? 0
    const w = ref.current?.offsetWidth ?? width
    const left = Math.min(Math.max(EDGE, anchor.left + anchor.width / 2 - w / 2), window.innerWidth - w - EDGE)
    const below = anchor.bottom + GAP
    const top = below + height <= window.innerHeight - EDGE ? below : Math.max(EDGE, anchor.top - height - GAP)
    setAt({ left, top })
  }, [anchor, width, children])

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    ref.current?.focus({ preventScroll: true })
    const outside = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && onClose()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onClose)
    window.addEventListener('scroll', onClose)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onClose)
      window.removeEventListener('scroll', onClose)
      opener?.focus({ preventScroll: true })
    }
  }, [onClose])

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      style={{ width: `min(${width}px, calc(100vw - ${EDGE * 2}px))`, left: at?.left ?? 0, top: at?.top ?? 0, visibility: at ? 'visible' : 'hidden' }}
      className="pop-in fixed z-50 max-h-[calc(100dvh-24px)] overflow-y-auto rounded-tile border border-border bg-card text-foreground shadow-[0_8px_32px_var(--device-shadow)] outline-none"
    >
      {children}
    </div>
  )
}
