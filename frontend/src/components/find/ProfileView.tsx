import { useState } from 'react'
import { ArrowLeftIcon, ArrowRightIcon, ChatCircleIcon, FlagIcon, SealCheckIcon, StarIcon } from '@phosphor-icons/react'
import { labelsOf, LANGUAGE_CHOICES, SPECIALTY_CHOICES } from './options'
import ReportDialog from '../app/chat/ReportDialog'
import RaisedButton from '../RaisedButton'
import { sampleReviews } from '@/data/sampleReviews'
import { bookHref } from '@/lib/booking-routes'
import { chatHref } from '@/lib/chat'
import { useChats } from '@/lib/chatStore'
import { dayKey, relativeDay, time, TIME_ZONE_LABEL } from '@/lib/dates'
import { hasRating, lowestFee, type Practitioner } from '@/lib/directory'
import { naira } from '@/lib/format'
import { SERVICE_NAMES } from '@/lib/services'
import { openSlots } from '@/lib/slots'

// Copy: docs/design/copy/client/03-directory-profile.md

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="rounded-card bg-card p-5 ring-1 ring-foreground/10">
      <h2 className="text-[17px] font-medium">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

/** A practitioner's profile (FR-10), shared by the dashboard and the public page. */
export default function ProfileView({ person, backHref }: { person: Practitioner; backHref: string }) {
  const [reporting, setReporting] = useState(false)
  const booked = useChats().some(c => c.id === person.id)
  const next = openSlots(person).flatMap(d => d.times).slice(0, 4)

  return (
    <>
      <a href={backHref} className="inline-flex items-center gap-1.5 text-small font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon size={14} aria-hidden />
        All practitioners
      </a>

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col items-start gap-4 rounded-card bg-card p-5 ring-1 ring-foreground/10 sm:flex-row sm:items-center">
            <img src={person.photo} alt="" className="size-24 rounded-full object-cover object-top" />
            <div>
              <h1 className="text-[24px] font-normal leading-tight">
                {person.name}
                <SealCheckIcon size={18} weight="fill" className="ml-2 inline align-[-2px] text-positive" aria-label="Verified" />
              </h1>
              <p className="text-[15px] text-muted-foreground">{person.profession}</p>
              <p className="mt-1 flex items-center gap-1.5 text-small">
                {hasRating(person) ? (
                  <>
                    <StarIcon size={14} weight="fill" className="text-star" aria-hidden />
                    {person.rating!.toFixed(1)} from {person.ratingCount} ratings
                  </>
                ) : (
                  'New on Wellora'
                )}
              </p>
              <p className="mt-1 text-caption text-muted-foreground">We checked this licence on NAMMS.</p>
            </div>
          </div>

          <Section title="About">
            <p className="text-[15px]">{person.bio}</p>
          </Section>

          <Section title="Helps with">
            <ul className="flex flex-wrap gap-1.5">
              {labelsOf(SPECIALTY_CHOICES, person.specialties).map(tag => (
                <li key={tag} className="rounded-[8px] bg-foreground/[0.07] px-2.5 py-1 text-small font-medium">
                  {tag}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-small text-muted-foreground">Speaks {labelsOf(LANGUAGE_CHOICES, person.languages).join(', ')}</p>
          </Section>

          <Section title="What clients say">
            <p className="text-caption text-muted-foreground">Reviews come from verified clients, with no names. Ratings are out of 5 stars.</p>
            {hasRating(person) ? (
              <ul className="mt-3 divide-y divide-border">
                {sampleReviews.map(review => (
                  <li key={review.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="flex items-center gap-1 text-caption text-muted-foreground">
                      <span role="img" aria-label={`${review.stars} stars`} className="flex text-star">
                        {Array.from({ length: review.stars }, (_, i) => (
                          <StarIcon key={i} size={13} weight="fill" aria-hidden />
                        ))}
                      </span>
                      <span className="ml-1">Verified client · {review.when}</span>
                    </p>
                    <p className="mt-1 text-[15px]">{review.text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-small">New on Wellora.</p>
            )}
          </Section>
        </div>

        <div className="flex flex-col gap-3 lg:sticky lg:top-3">
          <Section title="Services and fees">
            <ul className="divide-y divide-border">
              {person.services.map(service => (
                <li key={service.type} className="flex justify-between gap-3 py-2 text-[15px] first:pt-0">
                  <span>
                    {SERVICE_NAMES[service.type]}
                    <span className="block text-caption text-muted-foreground">{service.durationMinutes} minutes</span>
                  </span>
                  <span className="font-medium">{naira(service.feeKobo / 100)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-caption text-muted-foreground">Cancel 24 hours or more before and you're refunded in full. Less than 24 hours before, there's no refund.</p>
            <RaisedButton href={bookHref(person.id)} className="mt-4 w-full justify-center" iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
              Book from {naira(lowestFee(person) / 100)}
            </RaisedButton>
            {booked && (
              <a href={chatHref(person.id)} className="mt-2 flex h-11 items-center justify-center gap-2 rounded-btn border border-border text-[15px] font-medium hover:border-foreground/50">
                <ChatCircleIcon size={16} aria-hidden />
                Message
              </a>
            )}
          </Section>

          <Section title="Next available times">
            <ul className="grid grid-cols-2 gap-1.5">
              {next.map(slot => (
                <li key={slot.getTime()}>
                  <a href={`${bookHref(person.id)}?at=${slot.toISOString()}`} className="block rounded-input border border-border px-3 py-2 text-small hover:border-foreground/40">
                    <span className="block font-medium">{relativeDay(slot)}</span>
                    {time(slot)} {TIME_ZONE_LABEL}
                  </a>
                </li>
              ))}
            </ul>
            <span className="sr-only">From {dayKey(person.nextAvailableAt)}</span>
          </Section>

          <button type="button" onClick={() => setReporting(true)} className="inline-flex items-center gap-1.5 self-start text-small text-muted-foreground hover:text-foreground">
            <FlagIcon size={14} aria-hidden />
            Report this profile
          </button>
        </div>
      </div>

      {reporting && <ReportDialog title="Report this profile" body="Tell us what's wrong. Our team will look at it." onClose={() => setReporting(false)} />}
    </>
  )
}
