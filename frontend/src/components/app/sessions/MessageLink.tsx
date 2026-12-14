import { ChatCircleIcon } from '@phosphor-icons/react'
import { chatHref, slug } from '@/lib/chat'

/** The icon at a session card's top right that opens the chat with its practitioner. */
export default function MessageLink({ name, className = '' }: { name: string; className?: string }) {
  return (
    <a
      href={chatHref(slug(name))}
      aria-label={`Message ${name}`}
      title={`Message ${name}`}
      className={`grid size-8 shrink-0 place-items-center rounded-full border border-border hover:border-foreground/50 ${className}`}
    >
      <ChatCircleIcon size={16} aria-hidden />
    </a>
  )
}
