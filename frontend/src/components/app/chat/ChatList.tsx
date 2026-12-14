import { useState } from 'react'
import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import ChatRow from './ChatRow'
import EmptyArt from '../EmptyArt'
import type { Conversation } from '@/lib/chat'

const FILTERS = { all: 'All', unread: 'Unread' } as const
type Filter = (typeof FILTERS)[keyof typeof FILTERS]

type ChatListProps = { chats: Conversation[]; activeId?: string; onOpen: (id: string) => void; className?: string }

/** Search, All or Unread, then one row per practitioner. */
export default function ChatList({ chats, activeId, onOpen, className = '' }: ChatListProps) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>(FILTERS.all)
  const shown = chats.filter(c => (filter === FILTERS.all || c.unread > 0) && c.name.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <div className={`min-h-0 flex-col ${className}`}>
      <div className="px-3 pt-3">
        <h1 className="text-[20px] font-normal leading-tight">Messages</h1>
        <label className="mt-2 flex h-9 items-center gap-2 rounded-input bg-foreground/[0.06] px-3">
          <MagnifyingGlassIcon size={16} className="shrink-0 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            aria-label="Search conversations"
            placeholder="Search conversations"
            className="w-full bg-transparent text-small outline-none placeholder:text-subtle"
          />
        </label>
        <div role="group" aria-label="Show" className="mt-2 flex gap-5 border-b border-border">
          {Object.values(FILTERS).map(name => (
            <button
              key={name}
              type="button"
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
              className={`-mb-px border-b-2 pb-2 text-small ${filter === name ? 'border-link font-medium' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {shown.length ? (
        <ul className="min-h-0 flex-1 overflow-y-auto p-1.5">
          {shown.map(chat => (
            <li key={chat.id}>
              <ChatRow chat={chat} active={chat.id === activeId} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center px-6 py-10 text-center">
          <EmptyArt className="max-w-[140px]" />
          <p className="mt-4 text-small text-muted-foreground">
            {chats.length ? 'Nothing matches.' : "No messages yet. You can message a practitioner once you've booked a session with them."}
          </p>
        </div>
      )}
    </div>
  )
}
