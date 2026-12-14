import { useState } from 'react'
import { BookmarkSimpleIcon, CheckIcon, SealCheckIcon, ShareNetworkIcon, StarIcon } from '@phosphor-icons/react'
import RaisedButton from '../RaisedButton'
import { bookHref, profileHref } from '@/lib/booking-routes'
import { relativeDay } from '@/lib/dates'
import { hasRating, lowestFee, type Practitioner } from '@/lib/directory'
import { naira } from '@/lib/format'
import { toggleSaved, useSaved } from '@/lib/savedStore'
import { ROUTES } from '@/lib/routes'

const corner = 'grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground'

/** A practitioner (owner's reference): photo, name, what they help with, three facts, then book or save. */
export default function PractitionerCard({ person, tags }: { person: Practitioner; tags: string[] }) {
  const saved = useSaved().includes(person.id)
  const [copied, setCopied] = useState(false)

  const share = async () => {
    const url = `${window.location.origin}${ROUTES.practitioners}/${person.id}`
    try {
      if (navigator.share) await navigator.share({ title: `${person.name} on Wellora`, url })
      else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }
    } catch {
      // Closed the share sheet, or the clipboard is blocked: nothing to do.
    }
  }

  const facts = [
    {
      label: hasRating(person) ? `${person.ratingCount} ratings` : 'Rating',
      value: hasRating(person) ? (
        <>
          <StarIcon size={14} weight="fill" className="text-star" aria-hidden />
          {person.rating!.toFixed(1)}
        </>
      ) : (
        'New'
      ),
    },
    { label: 'Next free', value: relativeDay(person.nextAvailableAt) },
    { label: 'Per session', value: naira(lowestFee(person) / 100) },
  ]

  return (
    <article className="@container relative flex h-full flex-col rounded-[24px] bg-card p-4 xl:p-5 ring-1 ring-foreground/10 transition-shadow duration-200 focus-within:ring-2 focus-within:ring-link hover:ring-2 hover:ring-link">
      <div className="flex items-start justify-between">
        <img src={person.photo} alt="" loading="lazy" className="size-16 rounded-full object-cover object-top" />
        <button type="button" onClick={share} aria-label={`Share ${person.name}`} title={copied ? 'Link copied' : 'Share'} className={`${corner} relative z-10`}>
          {copied ? <CheckIcon size={18} aria-hidden /> : <ShareNetworkIcon size={18} aria-hidden />}
        </button>
      </div>

      <h3 className="mt-3 text-[20px] font-medium leading-tight">
        <a href={profileHref(person.id)} className="rounded-[4px] outline-none after:absolute after:inset-0 after:rounded-[24px]">
          {person.name}
        </a>
        <SealCheckIcon size={16} weight="fill" className="ml-1.5 inline align-[-2px] text-positive" aria-label="Verified" />
      </h3>
      <p className="mt-0.5 text-small text-muted-foreground">{person.profession}</p>

      <ul className="mt-3 flex flex-wrap gap-1.5">
        {tags.map(tag => (
          <li key={tag} className="rounded-[8px] bg-foreground/[0.07] px-2 py-1 text-caption font-medium">
            {tag}
          </li>
        ))}
      </ul>

      <dl className="mt-auto grid grid-cols-3 gap-2 pt-4 text-center">
        {facts.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="whitespace-nowrap text-[11px] text-subtle @min-[280px]:text-caption">{label}</dt>
            <dd className="flex items-center justify-center gap-1 whitespace-nowrap text-[13px] font-medium @min-[280px]:text-[15px]">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="relative z-10 mt-4 flex gap-2">
        <RaisedButton href={bookHref(person.id)} tone="light" className="!h-11 flex-1 justify-center">
          Book session
        </RaisedButton>
        <button
          type="button"
          onClick={() => toggleSaved(person.id)}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${person.name} from saved` : `Save ${person.name}`}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-border hover:border-foreground/50"
        >
          <BookmarkSimpleIcon size={18} weight={saved ? 'fill' : 'regular'} className={saved ? 'text-link' : ''} aria-hidden />
        </button>
      </div>
    </article>
  )
}
