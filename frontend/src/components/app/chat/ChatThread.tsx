import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowLeftIcon, FlagIcon, LockSimpleIcon, PhoneIcon } from '@phosphor-icons/react'
import Bubble from './Bubble'
import Composer from './Composer'
import ReportDialog from './ReportDialog'
import { SENDER, type Conversation } from '@/lib/chat'
import { retryMessage, sendMessage } from '@/lib/chatStore'
import { dayKey, relativeDay } from '@/lib/dates'
import { ROUTES } from '@/lib/routes'

const REPORTS = { message: 'Report a message', chat: 'Report this conversation' } as const

const onConnection = (notify: () => void) => {
  window.addEventListener('online', notify)
  window.addEventListener('offline', notify)
  return () => {
    window.removeEventListener('online', notify)
    window.removeEventListener('offline', notify)
  }
}

const icon = 'grid size-10 shrink-0 place-items-center rounded-full hover:bg-foreground/[0.07]'

/** One open conversation: who it is with, the crisis notice, the messages and the composer. */
export default function ChatThread({ chat, onBack, onProfile }: { chat: Conversation; onBack: () => void; onProfile: () => void }) {
  const [report, setReport] = useState<(typeof REPORTS)[keyof typeof REPORTS] | null>(null)
  const online = useSyncExternalStore(onConnection, () => navigator.onLine)
  const scroller = useRef<HTMLDivElement>(null)
  const firstName = chat.name.split(' ')[0]

  // Open at the newest message, follow new ones, and stay there when the pane changes size.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const toEnd = () => (el.scrollTop = el.scrollHeight)
    toEnd()
    const observer = new ResizeObserver(toEnd)
    observer.observe(el)
    return () => observer.disconnect()
  }, [chat.messages.length])

  return (
    <section aria-label={`Chat with ${chat.name}`} className="flex min-h-0 min-w-0 flex-col bg-background/40">
      <header className="flex items-center gap-2 border-b border-border px-2 py-1">
        <button type="button" onClick={onBack} aria-label="Back to messages" className={`${icon} lg:hidden`}>
          <ArrowLeftIcon size={18} aria-hidden />
        </button>
        <h2 className="min-w-0 flex-1">
          <button type="button" onClick={onProfile} title="View profile" className="flex max-w-full items-center gap-2 rounded-input py-0.5 pr-2 text-left hover:bg-foreground/[0.05]">
            <img src={chat.photo} alt="" className="size-10 shrink-0 rounded-full object-cover object-top" />
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-medium">{chat.name}</span>
              <span className="block text-caption text-muted-foreground">{chat.profession}</span>
            </span>
          </button>
        </h2>
        <button type="button" onClick={() => setReport(REPORTS.chat)} aria-label={REPORTS.chat} title={REPORTS.chat} className={icon}>
          <FlagIcon size={18} aria-hidden />
        </button>
      </header>

      {/* Stays on every conversation (FR-31) */}
      <p className="flex items-center justify-center gap-2 border-b border-border px-3 py-1 text-center text-caption text-muted-foreground">
        <PhoneIcon size={12} className="shrink-0" aria-hidden />
        <span>
          Not for emergencies. If you're in danger, see{' '}
          <a href={ROUTES.crisis} className="font-medium text-link underline">
            crisis help
          </a>
          .
        </span>
      </p>

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        <p className="mx-auto flex max-w-[420px] items-start gap-2 text-center text-caption text-subtle">
          <LockSimpleIcon size={14} className="mt-0.5 shrink-0" aria-hidden />
          Only you and {firstName} can read this chat. Our team can see it if we need to keep people safe or look into a report, and we log each time.
        </p>
        <ol className="mt-2 flex flex-col gap-1.5">
          {chat.messages.map((message, i) => {
            const sent = new Date(message.sentAt)
            const newDay = i === 0 || dayKey(sent) !== dayKey(new Date(chat.messages[i - 1].sentAt))
            return (
              <li key={message.id} className="contents">
                <ol className="contents">
                  {newDay && <li className="py-2 text-center text-caption font-medium text-subtle">{relativeDay(sent)}</li>}
                  <Bubble message={message} photo={chat.photo} onRetry={() => retryMessage(chat.id, message.id)} onReport={() => setReport(REPORTS.message)} />
                </ol>
              </li>
            )
          })}
        </ol>
      </div>

      {!online && chat.messages.some(m => m.from === SENDER.me) && (
        <p role="status" className="border-t border-border px-3 py-2 text-center text-caption text-muted-foreground">
          You're offline. We'll send your message when you're back.
        </p>
      )}
      {chat.closed ? (
        <p className="border-t border-border px-4 py-4 text-center text-small text-muted-foreground">
          {firstName} has closed this chat. You can still read it.
        </p>
      ) : (
        <Composer key={chat.id} onSend={content => sendMessage(chat.id, content)} />
      )}

      {report && <ReportDialog title={report} onClose={() => setReport(null)} />}
    </section>
  )
}
