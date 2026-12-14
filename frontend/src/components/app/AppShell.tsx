import { useEffect, useState, type ReactNode } from 'react'
import { MagnifyingGlassIcon, StarFourIcon } from '@phosphor-icons/react'
import AskDialog from './AskDialog'
import SearchDialog from './SearchDialog'
import { AccountMenu, Notifications } from './TopMenus'
import CrisisButton from '../CrisisButton'
import Logo from '../Logo'
import { ASSISTANT, SECTIONS_NAV, TOOLS_NAV, type AppLink } from '@/data/appNav'
import { dayKey, longDay } from '@/lib/dates'
import { currentPath, ROUTES } from '@/lib/routes'

const DIALOGS = { search: 'search', ask: 'ask' } as const
type OpenDialog = (typeof DIALOGS)[keyof typeof DIALOGS] | null

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)

const isCurrent = (href: string) => {
  const path = currentPath()
  return href === ROUTES.app ? path === href : path === href || path.startsWith(`${href}/`)
}

const row = 'flex h-11 w-full items-center gap-3 rounded-input px-3 text-[15px] transition-colors'
const rowState = (on: boolean) => (on ? 'bg-foreground/[0.08] font-medium text-foreground' : 'text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground')

function NavRow({ link: { label, href, icon: LinkIcon } }: { link: AppLink }) {
  const on = isCurrent(href)
  return (
    <li>
      <a href={href} aria-current={on ? 'page' : undefined} className={`${row} ${rowState(on)}`}>
        <LinkIcon size={20} weight="light" aria-hidden />
        {label}
      </a>
    </li>
  )
}

/*
 * The signed-in frame. Desktop: a floating sidebar (search, the four sections, tools) and a top line with
 * the date, notifications and account. Phones: a top bar and bottom tabs. Crisis help is one tap on both.
 * Ctrl K or Cmd K opens search from anywhere.
 */
export default function AppShell({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<OpenDialog>(null)
  const close = () => setDialog(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setDialog(DIALOGS.search)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="min-h-dvh bg-background lg:pl-[264px]">
      <aside className="fixed inset-y-3 left-3 hidden w-[240px] flex-col overflow-y-auto rounded-card bg-card p-4 ring-1 ring-foreground/10 lg:flex">
        <Logo />
        <button type="button" onClick={() => setDialog(DIALOGS.search)} className="mt-6 flex h-10 items-center gap-2 rounded-input border border-border bg-background/50 px-3 text-small text-muted-foreground hover:border-foreground/30">
          <MagnifyingGlassIcon size={16} aria-hidden />
          <span className="flex-1 text-left">Search</span>
          <kbd className="rounded-[6px] bg-foreground/[0.08] px-1.5 font-sans text-caption">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
        </button>

        <nav aria-label="Main" className="mt-5">
          <ul className="flex flex-col gap-1">
            {SECTIONS_NAV.map(link => (
              <NavRow key={link.href} link={link} />
            ))}
          </ul>
          <p className="mt-6 px-3 text-caption font-medium uppercase tracking-[0.12em] text-subtle">Tools</p>
          <ul className="mt-2 flex flex-col gap-1">
            <li>
              <button type="button" onClick={() => setDialog(DIALOGS.ask)} className={`${row} ${rowState(false)}`}>
                <StarFourIcon size={20} weight="light" aria-hidden />
                Ask {ASSISTANT}
              </button>
            </li>
            {TOOLS_NAV.map(link => (
              <NavRow key={link.href} link={link} />
            ))}
          </ul>
        </nav>

        <div className="mt-auto rounded-tile border border-border p-3">
          <p className="text-small text-muted-foreground">Wellora isn't an emergency service.</p>
          <CrisisButton className="mt-2 w-full justify-center" />
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center gap-1 border-b border-border bg-background px-4 py-2 lg:static lg:justify-end lg:gap-2 lg:border-0 lg:px-8 lg:pt-5">
        <span className="mr-auto lg:hidden">
          <Logo />
        </span>
        <p className="mr-2 hidden text-small text-muted-foreground lg:block">{longDay(dayKey(new Date()))}</p>
        <button type="button" onClick={() => setDialog(DIALOGS.search)} aria-label="Search" className="grid size-10 place-items-center rounded-btn hover:bg-foreground/[0.07] lg:hidden">
          <MagnifyingGlassIcon size={20} aria-hidden />
        </button>
        <CrisisButton compact className="size-10 justify-center lg:hidden" />
        <Notifications />
        <AccountMenu onAsk={() => setDialog(DIALOGS.ask)} />
      </header>

      <main className="px-4 pb-28 pt-4 lg:px-8 lg:pb-10 lg:pt-2">
        <div className="mx-auto max-w-[1100px]">{children}</div>
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid grid-cols-4">
          {SECTIONS_NAV.map(({ label, href, icon: LinkIcon }) => {
            const on = isCurrent(href)
            return (
              <li key={href}>
                <a href={href} aria-current={on ? 'page' : undefined} className={`flex h-16 flex-col items-center justify-center gap-1 text-caption ${on ? 'font-medium text-link' : 'text-muted-foreground'}`}>
                  <LinkIcon size={22} weight={on ? 'regular' : 'light'} aria-hidden />
                  {label}
                </a>
              </li>
            )
          })}
        </ul>
      </nav>

      {dialog === DIALOGS.search && <SearchDialog onClose={close} />}
      {dialog === DIALOGS.ask && <AskDialog onClose={close} />}
    </div>
  )
}
