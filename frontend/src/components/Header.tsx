import { useCallback, useState } from 'react'
import { ArrowRightIcon } from '@phosphor-icons/react'
import { PhoneIcon } from '@phosphor-icons/react'
import NotchNav, { type NavItem } from './NotchNav'
import MobileMenu, { MenuToggle } from './MobileMenu'
import wordmark from '@/assets/logo/wordmark-white.png'
import { SECTIONS, sectionHref } from '@/lib/sections'
import { useScrollUpReveal } from '@/lib/useScrollUpReveal'

// Labels from docs/design/copy/public/01-header.md
// No directory page yet: "Find a practitioner" goes to Meet some practitioners; "Help" goes to the FAQ.
const items: NavItem[] = [
  { label: 'Home', href: sectionHref(SECTIONS.top) },
  { label: 'Find a practitioner', href: sectionHref(SECTIONS.practitioners) },
  { label: 'How it works', href: sectionHref(SECTIONS.howItWorks) },
  { label: 'Pricing', href: sectionHref(SECTIONS.pricing) },
  { label: 'For practitioners', href: sectionHref(SECTIONS.forPractitioners) },
  { label: 'Help', href: sectionHref(SECTIONS.faq) },
]

/** `onLight`: brand-blue wordmark for white surfaces (the white file used as a mask), else the white file. */
function Logo({ base, small = false, onLight = false }: { base: string; small?: boolean; onLight?: boolean }) {
  const size = small ? 'h-5' : 'h-[26px]'
  return (
    <a href={`${base}${sectionHref(SECTIONS.top)}`} className="flex w-fit shrink-0 items-center rounded-btn text-on-ink" aria-label="Wellora home">
      {onLight ? (
        <span
          aria-hidden
          className={`${size} block aspect-[326/72] bg-brand`}
          style={{ mask: `url(${wordmark}) center / contain no-repeat`, WebkitMask: `url(${wordmark}) center / contain no-repeat` }}
        />
      ) : (
        <img src={wordmark} alt="" className={`${size} w-auto`} width={326} height={72} />
      )}
    </a>
  )
}

const crisisTones = {
  dark: 'border-on-ink/60 text-on-ink hover:border-on-ink hover:bg-on-ink/10',
  light: 'border-ink/30 text-ink hover:border-ink/60 hover:bg-ink/5',
}

/** `onLight` for white surfaces (the quick bar). */
function CrisisButton({ compact = false, onLight = false }: { compact?: boolean; onLight?: boolean }) {
  return (
    <a
      href="#crisis"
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
  base,
  shown,
  findHref,
  menuOpen,
  onMenu,
}: {
  base: string
  shown: boolean
  findHref: string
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
          <Logo base={base} small onLight />
          <div className="hidden items-center gap-2 lg:flex">
            <CrisisButton onLight />
            <a
              href={findHref}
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

/** `base` prefixes the in-page links: empty on the home page, the home path on other pages. */
export default function Header({ base = '' }: { base?: string }) {
  const links = base ? items.map(item => ({ ...item, href: `${base}${item.href}` })) : items
  // Which control opened the mobile menu, so the quick bar stays put while its menu is open.
  const [menuFrom, setMenuFrom] = useState<MenuFrom>(null)
  const [active, setActive] = useState(0)
  const close = useCallback(() => setMenuFrom(null), [])
  const revealed = useScrollUpReveal(SECTIONS.top)
  const toggleFrom = (from: Exclude<MenuFrom, null>) => setMenuFrom(current => (current ? null : from))

  return (
    <header className="relative z-10">
      {/* Sits above the mobile menu sheet so logo, crisis button and close stay in reach */}
      <div className="relative z-20 grid grid-cols-[1fr_auto] items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
        <Logo base={base} />

        <div className="hidden lg:block">
          <NotchNav items={links} />
        </div>

        <div className="hidden items-center justify-end gap-3 lg:flex min-[1150px]:gap-4">
          <span className="min-[1150px]:hidden">
            <CrisisButton compact />
          </span>
          <span className="hidden min-[1150px]:inline">
            <CrisisButton />
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 lg:hidden">
          <CrisisButton compact />
          <MenuToggle open={menuFrom === 'header'} controls="mobile-menu" onClick={() => toggleFrom('header')} />
        </div>
      </div>

      <QuickBar
        base={base}
        shown={revealed || menuFrom === 'bar'}
        findHref={`${base}${sectionHref(SECTIONS.practitioners)}`}
        menuOpen={menuFrom === 'bar'}
        onMenu={() => toggleFrom('bar')}
      />

      <MobileMenu id="mobile-menu" items={links} open={menuFrom !== null} active={active} onSelect={setActive} onClose={close} />
    </header>
  )
}
