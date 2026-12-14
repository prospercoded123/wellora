import { ArrowRightIcon } from '@phosphor-icons/react'
import { sampleMessages } from '@/data/sampleDashboard'
import { ROUTES } from '@/lib/routes'

/** The latest conversations. */
export default function MessagesCard() {
  return (
    <div className="flex h-full flex-col p-4">
      <h2 className="text-small text-muted-foreground">Messages</h2>
      <ul className="mt-2 flex flex-col gap-1.5">
        {sampleMessages.map(m => (
          <li key={m.id}>
            <a href={ROUTES.messages} className="flex items-center gap-3 rounded-input border border-border px-3 py-2 hover:border-foreground/40">
              <img src={m.photo} alt="" className="size-9 shrink-0 rounded-full object-cover object-top" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={`truncate text-[15px] ${m.unread > 0 ? 'font-medium' : ''}`}>{m.name}</span>
                  <span className="shrink-0 text-caption text-subtle">{m.when}</span>
                </span>
                <span className="block truncate text-small text-muted-foreground">{m.preview}</span>
              </span>
              {m.unread > 0 && (
                <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-brand px-1.5 text-caption font-medium text-brand-foreground">
                  {m.unread}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </a>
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
