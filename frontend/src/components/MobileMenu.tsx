import { ROUTES } from '@/lib/routes'
import { useEffect, useRef } from 'react'
import { ArrowRightIcon } from '@phosphor-icons/react'
import RaisedButton from './RaisedButton'
import type { NavItem } from './NotchNav'

/*
 * Named effect: Sheet drop. On phones and tablets the menu is an ink sheet that drops from the top
 * edge behind the header row (logo, crisis button and close stay on top). Links rise in one by one;
 * the current page sits in a raised blue pill, like the desktop nav.
 * Closes on Escape, a tap on the dimmed page or a link. Locks page scroll while open.
 */

type MobileMenuProps = {
  id: string
  items: NavItem[]
  open: boolean
  active: number
  onSelect: (index: number) => void
  onClose: () => void
}

export function MenuToggle({
  open,
  controls,
  onClick,
  onLight = false,
}: {
  open: boolean
  controls: string
  onClick: () => void
  /** Ink bars for white surfaces (the quick bar). */
  onLight?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controls}
      aria-label={open ? 'Close menu' : 'Open menu'}
      data-open={open || undefined}
      className={`menu-toggle relative grid size-11 place-items-center rounded-btn ${onLight ? 'text-ink hover:bg-ink/5' : 'text-foreground hover:bg-foreground/10'}`}
    >
      <span aria-hidden="true" className="menu-toggle-bar" />
      <span aria-hidden="true" className="menu-toggle-bar" />
    </button>
  )
}

export default function MobileMenu({ id, items, open, active, onSelect, onClose }: MobileMenuProps) {
  const firstLink = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    const opener = document.activeElement as HTMLElement | null
    firstLink.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = overflow
      document.removeEventListener('keydown', onKey)
      opener?.focus({ preventScroll: true })
    }
  }, [open, onClose])

  return (
    <div data-open={open || undefined} inert={!open} className="sheet-drop lg:hidden">
      <div className="sheet-drop-backdrop fixed inset-0 bg-ink/60" onClick={onClose} aria-hidden="true" />
      <nav
        id={id}
        aria-label="Main"
        className="sheet-drop-panel fixed inset-x-0 top-0 max-h-dvh overflow-y-auto rounded-b-[24px] bg-background px-5 pb-6 pt-[84px]"
      >
        <ul className="flex flex-col gap-1">
          {items.map((item, i) => (
            <li key={item.href} className="sheet-drop-item" style={{ ['--i' as string]: i }}>
              <a
                ref={i === 0 ? firstLink : undefined}
                href={item.href}
                aria-current={i === active ? 'page' : undefined}
                onClick={() => {
                  onSelect(i)
                  onClose()
                }}
                className={[
                  'flex h-12 items-center rounded-btn px-5 text-[18px] font-medium transition-colors',
                  i === active ? 'raised text-brand-foreground' : 'text-foreground hover:bg-foreground/[0.07]',
                ].join(' ')}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>

        <div
          className="sheet-drop-item mt-6 grid grid-cols-2 gap-3 border-t border-foreground/10 pt-6"
          style={{ ['--i' as string]: items.length }}
        >
          <RaisedButton href={ROUTES.signUp} onClick={onClose} className="justify-center" iconEnd={<ArrowRightIcon size={16} aria-hidden="true" />}>
            Sign up
          </RaisedButton>
          <RaisedButton href={ROUTES.logIn} onClick={onClose} tone="light" className="justify-center">
            Log in
          </RaisedButton>
        </div>
      </nav>
    </div>
  )
}
