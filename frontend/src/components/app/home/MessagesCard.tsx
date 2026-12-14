import { ArrowRightIcon } from '@phosphor-icons/react'
import ChatRow from '../chat/ChatRow'
import { useChats } from '@/lib/chatStore'
import { ROUTES } from '@/lib/routes'

/** The latest conversations. A row opens that chat. */
export default function MessagesCard() {
  const chats = useChats().slice(0, 2)

  return (
    <div className="flex h-full flex-col p-4">
      <h2 className="text-small text-muted-foreground">Messages</h2>
      <ul className="mt-2 flex flex-col gap-1.5">
        {chats.map(chat => (
          <li key={chat.id}>
            <ChatRow chat={chat} className="border border-border !py-2" />
          </li>
        ))}
      </ul>
      <a href={ROUTES.messages} className="group mt-auto inline-flex items-center gap-1.5 self-center pt-2 text-small font-medium text-link">
        View all
        <ArrowRightIcon size={14} aria-hidden className="transition-transform duration-[180ms] group-hover:translate-x-1" />
      </a>
    </div>
  )
}
