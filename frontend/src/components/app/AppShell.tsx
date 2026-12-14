import { useEffect, useState, type ReactNode } from 'react'
import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import AskDialog from './AskDialog'
import SearchDialog from './SearchDialog'
import Sidebar from './Sidebar'
import TabBar from './TabBar'
import { AccountMenu, Notifications } from './TopMenus'
import CrisisButton from '../CrisisButton'
import Logo from '../Logo'
import { SECTIONS_NAV } from '@/data/appNav'
import { dayKey, longDay } from '@/lib/dates'
import { isCurrentSection } from '@/lib/routes'
import { useSidebarPin } from '@/lib/useSidebarPin'

const DIALOGS = { search: 'search', ask: 'ask' } as const
type OpenDialog = (typeof DIALOGS)[keyof typeof DIALOGS] | null

/*
 * The signed-in frame. Desktop: the sidebar (Sidebar.tsx, open or collapsed to icons) and a top line with
 * the date, notifications and account. Phones: a top bar and bottom tabs. Crisis help is one tap on both.
 * Ctrl K or Cmd K opens search from anywhere.
 */
/**
 * `immersive` gives the whole phone screen to the page (an open chat): no top bar, tabs or padding.
 * `fill` gives the desktop window to the page: full width and height, thin margins (Messages).
 */
export default function AppShell({ children, immersive = false, fill = false }: { children: ReactNode; immersive?: boolean; fill?: boolean }) {
  const [dialog, setDialog] = useState<OpenDialog>(null)
  const close = () => setDialog(null)
  const { pinned, toggle } = useSidebarPin()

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
    <div className={`min-h-dvh bg-background transition-[padding] duration-200 ${pinned ? 'lg:pl-[264px]' : 'lg:pl-[96px]'} ${fill ? 'lg:flex lg:h-dvh lg:flex-col' : ''}`}>
      <Sidebar pinned={pinned} onTogglePin={toggle} onSearch={() => setDialog(DIALOGS.search)} onAsk={() => setDialog(DIALOGS.ask)} />

      <header className={`${immersive ? 'hidden' : 'flex'} sticky top-0 z-20 items-center gap-1 border-b border-border bg-background px-4 py-2 lg:static lg:flex lg:justify-end lg:gap-2 lg:border-0 ${fill ? 'lg:px-3 lg:py-1' : 'lg:px-6 lg:pt-3'}`}>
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

      <main className={`lg:pt-0 ${fill ? 'lg:min-h-0 lg:flex-1 lg:px-3 lg:pb-3' : 'lg:px-6 lg:pb-6'} ${immersive ? '' : 'px-4 pb-24 pt-3'}`}>
        <div className={fill ? 'lg:h-full' : 'mx-auto max-w-[1100px]'}>{children}</div>
      </main>

      <TabBar items={SECTIONS_NAV} current={SECTIONS_NAV.findIndex(link => isCurrentSection(link.href))} className={`${immersive ? 'hidden' : ''} z-20 lg:hidden`} />

      {dialog === DIALOGS.search && <SearchDialog onClose={close} />}
      {dialog === DIALOGS.ask && <AskDialog onClose={close} />}
    </div>
  )
}
