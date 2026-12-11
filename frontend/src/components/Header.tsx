import { useCallback, useState } from 'react'
import { PhoneIcon } from '@phosphor-icons/react'
import NotchNav, { type NavItem } from './NotchNav'
import MobileMenu, { MenuToggle } from './MobileMenu'
import wordmark from '@/assets/logo/wordmark-white.png'
import { SECTIONS, sectionHref } from '@/lib/sections'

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

function Logo({ base }: { base: string }) {
  return (
    <a href={`${base}${sectionHref(SECTIONS.top)}`} className="flex w-fit shrink-0 items-center rounded-btn text-on-ink" aria-label="Wellora home">
      <img src={wordmark} alt="" className="h-[26px] w-auto" width={326} height={72} />
    </a>
  )
}

function CrisisButton({ compact = false }: { compact?: boolean }) {
  return (
    <a
      href="#crisis"
      className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-btn border border-on-ink/60 px-2.5 text-[13.5px] font-medium text-on-ink transition-colors hover:border-on-ink hover:bg-on-ink/10"
      aria-label={compact ? 'Need help now?' : undefined}
    >
      <PhoneIcon size={13} aria-hidden="true" />
      {!compact && <span>Need help now?</span>}
    </a>
  )
}

/** `base` prefixes the in-page links: empty on the home page, the home path on other pages. */
export default function Header({ base = '' }: { base?: string }) {
  const links = base ? items.map(item => ({ ...item, href: `${base}${item.href}` })) : items
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const close = useCallback(() => setOpen(false), [])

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
          <MenuToggle open={open} controls="mobile-menu" onClick={() => setOpen(o => !o)} />
        </div>
      </div>

      <MobileMenu id="mobile-menu" items={links} open={open} active={active} onSelect={setActive} onClose={close} />
    </header>
  )
}
