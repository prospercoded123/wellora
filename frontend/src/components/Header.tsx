import { useCallback, useState } from 'react'
import { ArrowRightIcon } from '@phosphor-icons/react'
import { PhoneIcon } from '@phosphor-icons/react'
import NotchNav, { type NavItem } from './NotchNav'
import MobileMenu, { MenuToggle } from './MobileMenu'
import ThemeToggle from './ThemeToggle'
import Wordmark from './Wordmark'
import wordmark from '@/assets/logo/wordmark-white.png'
import { currentPath, homeHref, ROUTES } from '@/lib/routes'
import { findPractitionerHref, SECTIONS, sectionHref } from '@/lib/sections'
import { useScrollUpReveal } from '@/lib/useScrollUpReveal'

// Labels from docs/design/copy/public/01-header.md
// No directory page yet: "Find a practitioner" goes to Meet some practitioners.
const items: NavItem[] = [
  { label: 'Home', href: sectionHref(SECTIONS.top) },
  { label: 'Find a practitioner', href: sectionHref(SECTIONS.practitioners) },
  { label: 'How it works', href: sectionHref(SECTIONS.howItWorks) },
  { label: 'Pricing', href: ROUTES.pricing },
  { label: 'For practitioners', href: ROUTES.forPractitioners },
]

function Logo({ small = false, onLight = false }: { small?: boolean; onLight?: boolean }) {
  return (
    <a href={homeHref(sectionHref(SECTIONS.top))} className="flex w-fit shrink-0 items-center rounded-btn" aria-label="Wellora home">
      <Wordmark src={wordmark} width={326} height={72} onLight={onLight} className={`w-auto ${small ? 'h-5' : 'h-[26px]'}`} />
    </a>
  )
}

const crisisTones = {
  dark: 'border-foreground/60 text-foreground hover:border-foreground hover:bg-foreground/10',
  light: 'border-ink/30 text-ink hover:border-ink/60 hover:bg-ink/5',
}

/** `onLight` for white surfaces (the quick bar). */
function CrisisButton({ compact = false, onLight = false }: { compact?: boolean; onLight?: boolean }) {
  return (
    <a
      href={ROUTES.crisis}
      className={`inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-btn border px-2.5 text-[13.5px] font-medium transition-colors ${crisisTones[onLight ? 'light' : 'dark']}`}
      aria-label={compact ? 'Need help now?' : undefined}
    >
      <PhoneIcon size={13} aria-hidden="true" />
      {!compact && <span>Need help now?</span>}
    </a>
  )
}

/*
 * Named effect: Quick bar. Once the reader is past the hero, scrolling up brings down a slim white raised pill
 * with the essentials: logo, crisis help and Find a practitioner (desktop), or logo, crisis icon and the
 * menu (phones). Scrolling down tucks it away. Keeps crisis help one tap away on the whole page.
 */
function QuickBar({
  shown,
  menuOpen,
  onMenu,
}: {
  shown: boolean
  menuOpen: boolean
  onMenu: () => void
}) {
  return (
    <div
      inert={!shown}
      aria-hidden={!shown || undefined}
      data-shown={shown || undefined}
      className="quick-bar fixed inset-x-3 top-3 z-30 mx-auto max-w-[620px]"
    >
      <div className="raised-light flex h-14 items-center justify-between gap-3 rounded-btn pl-5 pr-2">
        <div className="flex w-full items-center justify-between gap-3">
          <Logo small onLight />
          <div className="hidden items-center gap-2 lg:flex">
            <CrisisButton onLight />
            <a
              href={findPractitionerHref()}
              className="raised raised-btn group inline-flex h-10 items-center gap-1.5 px-4 text-[13.5px] font-medium text-brand-foreground"
            >
              Find a practitioner
              <ArrowRightIcon size={14} weight="bold" aria-hidden className="transition-transform duration-[180ms] ease-out group-hover:translate-x-1" />
            </a>
          </div>
          <div className="flex items-center gap-1 lg:hidden">
            <CrisisButton compact onLight />
            <MenuToggle open={menuOpen} controls="mobile-menu" onClick={onMenu} onLight />
          </div>
        </div>
      </div>
    </div>
  )
}

type MenuFrom = 'header' | 'bar' | null

export default function Header() {
  const links = items.map(item => ({ ...item, href: homeHref(item.href) }))
  // -1 on pages that aren't in the nav: nothing is marked as current there.
  const current = currentPath() === ROUTES.home ? 0 : links.findIndex(item => item.href === currentPath())
  // Which control opened the mobile menu, so the quick bar stays put while its menu is open.
  const [menuFrom, setMenuFrom] = useState<MenuFrom>(null)
  const [active, setActive] = useState(current)
  const close = useCallback(() => setMenuFrom(null), [])
  const revealed = useScrollUpReveal(SECTIONS.top)
  const toggleFrom = (from: Exclude<MenuFrom, null>) => setMenuFrom(current => (current ? null : from))

  return (
    <header className="relative z-10">
      {/* Sits above the mobile menu sheet so logo, crisis button and close stay in reach */}
      <div className="relative z-20 grid grid-cols-[1fr_auto] items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
        <Logo />

        <div className="hidden lg:block">
          <NotchNav items={links} initial={current} />
        </div>

        <div className="hidden items-center justify-end gap-3 lg:flex min-[1150px]:gap-4">
          <ThemeToggle />
          <span className="min-[1150px]:hidden">
            <CrisisButton compact />
          </span>
          <span className="hidden min-[1150px]:inline">
            <CrisisButton />
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 lg:hidden">
          <ThemeToggle />
          <CrisisButton compact />
          <MenuToggle open={menuFrom === 'header'} controls="mobile-menu" onClick={() => toggleFrom('header')} />
        </div>
      </div>

      <QuickBar
        shown={revealed || menuFrom === 'bar'}
        menuOpen={menuFrom === 'bar'}
        onMenu={() => toggleFrom('bar')}
      />

      <MobileMenu id="mobile-menu" items={links} open={menuFrom !== null} active={active} onSelect={setActive} onClose={close} />
    </header>
  )
}
