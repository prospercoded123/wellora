import { useCallback, useState, type MouseEvent } from 'react'
import { BellIcon, GearSixIcon, MoonIcon, QuestionIcon, SignOutIcon, SlidersHorizontalIcon, StarFourIcon, SunIcon } from '@phosphor-icons/react'
import Popover from './Popover'
import { ASSISTANT } from '@/data/appNav'
import { CLIENT, sampleNotifications } from '@/data/sampleDashboard'
import { ROUTES } from '@/lib/routes'
import { THEMES, useTheme } from '@/lib/theme'

const iconButton = 'relative grid size-10 shrink-0 place-items-center rounded-btn text-foreground transition-colors hover:bg-foreground/[0.07]'
const menuRow = 'flex w-full items-center gap-3 rounded-input px-3 py-2.5 text-left text-[15px] hover:bg-foreground/[0.07]'

/** Opens a popover under the button that was pressed. */
function useAnchor() {
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const open = (e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget.getBoundingClientRect())
  const close = useCallback(() => setAnchor(null), [])
  return { anchor, open, close }
}

export function Notifications() {
  const { anchor, open, close } = useAnchor()
  const [items, setItems] = useState(sampleNotifications)
  const unread = items.filter(n => n.unread).length

  return (
    <>
      <button type="button" onClick={open} aria-haspopup="dialog" aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'} className={iconButton}>
        <BellIcon size={20} aria-hidden />
        {unread > 0 && <span className="absolute right-2 top-2 size-2.5 rounded-full bg-sky ring-2 ring-background" />}
      </button>
      {anchor && (
        <Popover anchor={anchor} onClose={close} label="Notifications">
          <div className="flex items-center justify-between gap-3 px-4 pt-4">
            <p className="text-[15px] font-medium">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={() => setItems(items.map(n => ({ ...n, unread: false })))} className="text-small font-medium text-link hover:underline">
                Mark all read
              </button>
            )}
          </div>
          <ul className="p-2">
            {items.map(n => (
              <li key={n.id}>
                <a href={n.href} className={`flex gap-3 rounded-input px-2 py-2.5 ${n.href ? 'hover:bg-foreground/[0.07]' : ''}`}>
                  <span aria-hidden className={`mt-2 size-2 shrink-0 rounded-full ${n.unread ? 'bg-sky' : 'bg-transparent'}`} />
                  <span>
                    <span className="block text-[15px]">{n.title}</span>
                    <span className="block text-small text-muted-foreground">{n.detail}</span>
                    <span className="block text-caption text-subtle">{n.when}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Popover>
      )}
    </>
  )
}

export function AccountMenu({ onAsk }: { onAsk: () => void }) {
  const { anchor, open, close } = useAnchor()
  const { theme, toggle } = useTheme()
  const dark = theme === THEMES.dark
  const ThemeIcon = dark ? SunIcon : MoonIcon
  const links = [
    { label: 'Settings', href: ROUTES.settings, icon: GearSixIcon },
    { label: 'Your preferences', href: ROUTES.start, icon: SlidersHorizontalIcon },
    { label: 'Help', href: ROUTES.help, icon: QuestionIcon },
  ]

  return (
    <>
      <button type="button" onClick={open} aria-haspopup="dialog" aria-label="Your account" className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-[15px] font-medium text-brand-foreground">
        {CLIENT.firstName[0]}
      </button>
      {anchor && (
        <Popover anchor={anchor} onClose={close} label="Your account" width={260}>
          <p className="border-b border-border px-4 py-3 text-small text-muted-foreground">{CLIENT.email}</p>
          <div className="p-2">
            {links.map(({ label, href, icon: LinkIcon }) => (
              <a key={label} href={href} className={menuRow}>
                <LinkIcon size={18} aria-hidden />
                {label}
              </a>
            ))}
            <button
              type="button"
              className={menuRow}
              onClick={() => {
                close()
                onAsk()
              }}
            >
              <StarFourIcon size={18} aria-hidden />
              Ask {ASSISTANT}
            </button>
            <button type="button" className={menuRow} onClick={toggle}>
              <ThemeIcon size={18} aria-hidden />
              {dark ? 'Light mode' : 'Dark mode'}
            </button>
            <a href={ROUTES.logIn} className={menuRow}>
              <SignOutIcon size={18} aria-hidden />
              Log out
            </a>
          </div>
        </Popover>
      )}
    </>
  )
}
