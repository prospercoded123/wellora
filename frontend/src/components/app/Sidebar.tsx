import { useState } from 'react'
import { MagnifyingGlassIcon, SidebarSimpleIcon, StarFourIcon } from '@phosphor-icons/react'
import CrisisButton from '../CrisisButton'
import Logo from '../Logo'
import { ASSISTANT, SECTIONS_NAV, TOOLS_NAV, type AppLink } from '@/data/appNav'
import { isCurrentSection } from '@/lib/routes'

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)

// Icons sit at the same spot open or closed, so only the words come and go.
const row = 'flex h-11 w-full items-center gap-3 overflow-hidden whitespace-nowrap rounded-input px-3.5 text-[15px] transition-colors'
const rowState = (on: boolean) => (on ? 'bg-foreground/[0.08] font-medium text-foreground' : 'text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground')
const word = (open: boolean) => `transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`

function NavRow({ link: { label, href, icon: LinkIcon }, open }: { link: AppLink; open: boolean }) {
  const on = isCurrentSection(href)
  return (
    <li>
      <a href={href} title={open ? undefined : label} aria-current={on ? 'page' : undefined} className={`${row} ${rowState(on)}`}>
        <LinkIcon size={20} weight="light" className="shrink-0" aria-hidden />
        <span className={word(open)}>{label}</span>
      </a>
    </li>
  )
}

type SidebarProps = { pinned: boolean; onTogglePin: () => void; onSearch: () => void; onAsk: () => void }

/*
 * The desktop sidebar: search, the four sections, tools and crisis help. Pinned, it stays open beside
 * the page. Not pinned, it collapses to an icon rail and flows out over the page on hover or keyboard
 * focus, without moving the content. The button at the top left switches between the two.
 */
export default function Sidebar({ pinned, onTogglePin, onSearch, onAsk }: SidebarProps) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const open = pinned || hovered || focused
  const toggleLabel = pinned ? 'Collapse the sidebar automatically' : 'Keep the sidebar open'

  return (
    <aside
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      // Only keyboard focus opens it: a mouse click on a row mustn't hold it open.
      onFocus={e => e.target.matches(':focus-visible') && setFocused(true)}
      onBlur={e => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
      className={`fixed inset-y-3 left-3 z-30 hidden flex-col overflow-y-auto overflow-x-hidden rounded-card bg-card p-3 ring-1 ring-foreground/10 transition-[width] duration-200 ease-out lg:flex ${
        open ? 'w-[240px]' : 'w-[72px]'
      } ${!pinned && open ? 'shadow-[0_8px_32px_var(--device-shadow)]' : ''}`}
    >
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => {
            onTogglePin()
            // Collapse at once, even though the pointer is still over it.
            setHovered(false)
            setFocused(false)
          }}
          aria-pressed={pinned}
          aria-label={toggleLabel}
          title={toggleLabel}
          className="grid size-12 shrink-0 place-items-center rounded-input text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground"
        >
          <SidebarSimpleIcon size={20} weight={pinned ? 'fill' : 'light'} aria-hidden />
        </button>
        <span className={word(open)}>
          <Logo />
        </span>
      </div>

      <button
        type="button"
        onClick={onSearch}
        aria-label="Search"
        className="mt-4 flex h-11 shrink-0 items-center gap-3 overflow-hidden whitespace-nowrap rounded-input border border-border bg-background/50 px-[13px] text-small text-muted-foreground hover:border-foreground/30"
      >
        <MagnifyingGlassIcon size={20} weight="light" className="shrink-0" aria-hidden />
        <span className={`flex-1 text-left ${word(open)}`}>Search</span>
        <kbd className={`rounded-[6px] bg-foreground/[0.08] px-1.5 font-sans text-caption ${word(open)}`}>{isMac ? '⌘K' : 'Ctrl K'}</kbd>
      </button>

      <nav aria-label="Main" className="mt-4">
        <ul className="flex flex-col gap-1">
          {SECTIONS_NAV.map(link => (
            <NavRow key={link.href} link={link} open={open} />
          ))}
        </ul>
        <p className={`mt-5 whitespace-nowrap px-3.5 text-caption font-medium uppercase tracking-[0.12em] text-subtle ${word(open)}`}>Tools</p>
        <ul className="mt-2 flex flex-col gap-1">
          <li>
            <button type="button" onClick={onAsk} title={open ? undefined : `Ask ${ASSISTANT}`} className={`${row} ${rowState(false)}`}>
              <StarFourIcon size={20} weight="light" className="shrink-0" aria-hidden />
              <span className={word(open)}>Ask {ASSISTANT}</span>
            </button>
          </li>
          {TOOLS_NAV.map(link => (
            <NavRow key={link.href} link={link} open={open} />
          ))}
        </ul>
      </nav>

      <div className="mt-auto pt-3">
        <CrisisButton compact={!open} className="w-full justify-center" />
      </div>
    </aside>
  )
}
