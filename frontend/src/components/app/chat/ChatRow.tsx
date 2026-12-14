import { chatHref, preview, type Conversation } from '@/lib/chat'
import { dayKey, relativeDay, time } from '@/lib/dates'

type ChatRowProps = {
  chat: Conversation
  active?: boolean
  /** Opens in place; without it the link loads the Messages page on this chat. */
  onOpen?: (id: string) => void
  className?: string
}

/** A conversation in a list: photo, name, time, last message and how many are unread. */
export default function ChatRow({ chat, active = false, onOpen, className = '' }: ChatRowProps) {
  const last = chat.messages.at(-1)
  const sent = last && new Date(last.sentAt)
  const when = sent && (dayKey(sent) === dayKey(new Date()) ? time(sent) : relativeDay(sent))

  return (
    <a
      href={chatHref(chat.id)}
      aria-current={active ? 'true' : undefined}
      onClick={e => {
        if (!onOpen || e.ctrlKey || e.metaKey || e.shiftKey) return
        e.preventDefault()
        onOpen(chat.id)
      }}
      className={`flex items-center gap-3 rounded-input px-3 py-2.5 ${active ? 'bg-brand-tint' : 'hover:bg-foreground/[0.05]'} ${className}`}
    >
      <img src={chat.photo} alt="" className="size-10 shrink-0 rounded-full object-cover object-top" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={`truncate text-[15px] ${chat.unread ? 'font-medium' : ''}`}>{chat.name}</span>
          <span className="shrink-0 text-caption text-subtle">{when}</span>
        </span>
        <span className="block truncate text-small text-muted-foreground">{preview(last)}</span>
      </span>
      {chat.unread > 0 && (
        <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-brand px-1.5 text-caption font-medium text-brand-foreground">
          {chat.unread}
          <span className="sr-only"> unread</span>
        </span>
      )}
    </a>
  )
}
