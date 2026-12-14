import { useEffect } from 'react'
import { ArrowLeftIcon, ArrowRightIcon, SealCheckIcon } from '@phosphor-icons/react'
import RaisedButton from '../../RaisedButton'
import { BOOK_HREF, samplePractitioners } from '@/data/samplePractitioners'
import { slug, type Conversation } from '@/lib/chat'
import { naira } from '@/lib/format'

// TODO: the practitioner details page isn't built yet. It will live at /app/find/:id.
const DETAILS_HREF = '#details'

/**
 * The practitioner beside the chat. A third column on wide screens, a sheet over the chat on
 * smaller desktops, and the whole screen on phones.
 */
export default function ProfilePanel({ chat, onClose }: { chat: Conversation; onClose: () => void }) {
  const person = samplePractitioners.find(p => slug(p.name) === chat.id)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const facts = person
    ? [
        ['Languages', person.languages.join(', ')],
        ['Fee', `${naira(person.fee)} for 50 minutes`],
        ['Sessions', 'Video, private chat'],
      ]
    : []

  return (
    <aside
      aria-label={`${chat.name}'s profile`}
      className="step-swap absolute inset-0 z-10 flex min-h-0 flex-col overflow-y-auto bg-card lg:left-auto lg:w-[300px] lg:border-l lg:border-border lg:shadow-[0_8px_32px_var(--device-shadow)] xl:static xl:w-auto xl:shadow-none"
    >
      <div className="p-2">
        <button type="button" onClick={onClose} aria-label="Close profile" className="grid size-10 place-items-center rounded-full hover:bg-foreground/[0.07]">
          <ArrowLeftIcon size={18} aria-hidden />
        </button>
      </div>

      <div className="flex flex-col items-center px-5 text-center">
        <img src={chat.photo} alt="" className="size-24 rounded-full object-cover object-top" />
        <h3 className="mt-3 text-[17px] font-medium">
          {chat.name}
          <SealCheckIcon size={16} weight="fill" className="ml-1.5 inline align-[-2px] text-positive" aria-label="Verified" />
        </h3>
        <p className="text-small text-muted-foreground">{chat.profession}</p>
      </div>

      <dl className="mx-5 mt-5 divide-y divide-border border-y border-border text-small">
        {facts.map(([term, value]) => (
          <div key={term} className="py-2.5">
            <dt className="text-caption text-subtle">{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-auto flex flex-col gap-2 p-5">
        <RaisedButton href={DETAILS_HREF} className="!h-10 justify-center !text-small" iconEnd={<ArrowRightIcon size={14} weight="bold" aria-hidden />}>
          View details
        </RaisedButton>
        <a href={BOOK_HREF} className="tile-action flex h-10 items-center justify-center rounded-btn text-small font-medium">
          Book a session
        </a>
      </div>
    </aside>
  )
}
