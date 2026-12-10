import { useState } from 'react'
import { ListIcon, PhoneIcon, XIcon } from '@phosphor-icons/react'
import NotchNav, { type NavItem } from './NotchNav'
import wordmark from '@/assets/logo/wordmark-white.png'

// Labels from docs/design/copy/public/01-header.md
const items: NavItem[] = [
  { label: 'Home', href: '#top' },
  { label: 'Find a practitioner', href: '#find' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'For practitioners', href: '#for-practitioners' },
  { label: 'Help', href: '#help' },
]

function Logo() {
  return (
    <a href="#top" className="flex w-fit shrink-0 items-center rounded-btn text-on-ink" aria-label="Wellora home">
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

export default function Header() {
  const [open, setOpen] = useState(false)

  return (
    <header className="relative z-10">
      <div className="grid grid-cols-[1fr_auto] items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
        <Logo />

        <div className="hidden lg:block">
          <NotchNav items={items} />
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
          <button
            type="button"
            onClick={() => setOpen(o => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="grid size-11 place-items-center rounded-btn text-on-ink hover:bg-on-ink/10"
          >
            {open ? <XIcon size={22} /> : <ListIcon size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label="Main" className="mt-4 rounded-card bg-on-ink p-2 lg:hidden">
          <ul>
            {items.map(item => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-btn px-4 py-3 font-medium text-ink hover:bg-muted"
                >
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <a href="#login" className="block rounded-btn px-4 py-3 font-medium text-ink hover:bg-muted">
                Log in
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  )
}
