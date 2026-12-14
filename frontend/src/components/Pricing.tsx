import { useState, type CSSProperties } from 'react'
import { ArrowRightIcon } from '@phosphor-icons/react'
import RaisedButton from './RaisedButton'
import OutlineButton from './OutlineButton'
import { ROUTES } from '@/lib/routes'
import { useInViewOnce } from '@/lib/useInViewOnce'
import { findPractitionerHref, SECTIONS } from '@/lib/sections'

// Copy: docs/design/copy/public/06-pricing.md

type Stop = { when: string; text: string }
/** The stretch of time between two stops. `open` is solid, `closed` is dashed (nothing back if you cancel here). */
type Segment = { tone: 'quiet' | 'open' | 'closed'; label?: string }
type Plan = { id: string; label: string; stops: Stop[]; segments: Segment[] }

const plans: Plan[] = [
  {
    id: 'single',
    label: 'One session',
    stops: [
      { when: 'You book', text: 'Pick a person and a time.' },
      { when: 'You pay', text: 'Pay to lock in your spot.' },
      { when: '24 hours before', text: 'Last chance to cancel and get your money back.' },
      { when: 'Your session', text: 'Join the video call.' },
    ],
    segments: [
      { tone: 'quiet' },
      { tone: 'open', label: 'Cancel: money back' },
      { tone: 'closed', label: 'Cancel: no money back' },
    ],
  },
  {
    id: 'regular',
    label: 'Weekly',
    stops: [
      { when: 'You agree', text: 'See the monthly cost first, then say yes.' },
      { when: '3 days before', text: "We take the month's payment from your card." },
      { when: 'First session', text: 'Your month of sessions starts.' },
      { when: 'Every week', text: 'Same time, same person. No need to book again.' },
    ],
    segments: [{ tone: 'quiet' }, { tone: 'open', label: 'Paid once a month' }, { tone: 'open' }],
  },
]

const segmentFill: Record<Segment['tone'], string> = {
  quiet: 'bg-border',
  open: 'bg-sky',
  closed: 'bg-[repeating-linear-gradient(90deg,var(--muted-foreground)_0_6px,transparent_6px_12px)]',
}
// Vertical (phone) version of the same fills.
const segmentFillY: Record<Segment['tone'], string> = {
  quiet: 'bg-border',
  open: 'bg-sky',
  closed: 'bg-[repeating-linear-gradient(180deg,var(--muted-foreground)_0_6px,transparent_6px_12px)]',
}

function SegmentLabel({ label }: { label: string }) {
  return (
    <span className="whitespace-nowrap rounded-btn border border-border bg-background px-2.5 py-1 text-caption font-medium text-muted-foreground">
      {label}
    </span>
  )
}

function Dot() {
  return <span className="block size-5 rounded-full border-[3px] border-sky bg-background" />
}

/** Desktop: stops in a row, moment above the line, detail below. */
function TimelineRow({ plan }: { plan: Plan }) {
  const n = plan.stops.length
  return (
    <div className="relative hidden md:block">
      {/* The line runs from the centre of the first stop to the centre of the last */}
      <div
        className="timeline-line absolute top-[45px] flex h-[3px]"
        style={{ left: `${50 / n}%`, right: `${50 / n}%` }}
        aria-hidden
      >
        {plan.segments.map((seg, i) => (
          <span key={i} className={`relative flex flex-1 justify-center ${segmentFill[seg.tone]}`}>
            {seg.label && (
              <span className="absolute -top-[14px]">
                <SegmentLabel label={seg.label} />
              </span>
            )}
          </span>
        ))}
      </div>

      <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {plan.stops.map((stop, i) => (
          <li key={stop.when} className="timeline-stop flex flex-col items-center px-3 text-center" style={{ '--i': i } as CSSProperties}>
            <span className="h-7 text-[17px] font-medium text-foreground">{stop.when}</span>
            <span className="mt-2">
              <Dot />
            </span>
            <span className="mt-4 max-w-[24ch] text-small leading-relaxed text-muted-foreground">{stop.text}</span>
          </li>
        ))}
      </ol>
      {/* Segment labels for screen readers, in reading order */}
      <ul className="sr-only">
        {plan.segments.filter(s => s.label).map(s => (
          <li key={s.label}>{s.label}</li>
        ))}
      </ul>
    </div>
  )
}

/** Phone: the same timeline, running down. */
function TimelineColumn({ plan }: { plan: Plan }) {
  return (
    <ol className="md:hidden">
      {plan.stops.map((stop, i) => {
        const seg = plan.segments[i]
        return (
          <li key={stop.when} className="timeline-stop grid grid-cols-[20px_1fr] gap-x-4" style={{ '--i': i } as CSSProperties}>
            <span className="flex flex-col items-center">
              <Dot />
              {seg && (
                <span
                  className={`timeline-line my-1 w-[3px] flex-1 origin-top [--line-from-x:1] [--line-from-y:0] ${segmentFillY[seg.tone]}`}
                  aria-hidden
                />
              )}
            </span>
            <span className={`flex flex-col ${seg ? 'pb-6' : ''}`}>
              <span className="text-[17px] font-medium leading-5 text-foreground">{stop.when}</span>
              <span className="mt-1 text-small leading-relaxed text-muted-foreground">{stop.text}</span>
              {seg?.label && (
                <span className="mt-3">
                  <SegmentLabel label={seg.label} />
                </span>
              )}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** `pageTitle` makes the heading the page's h1 (the Pricing page). */
export default function Pricing({ pageTitle = false }: { pageTitle?: boolean }) {
  const Title = pageTitle ? 'h1' : 'h2'
  const [planIndex, setPlanIndex] = useState(0)
  const plan = plans[planIndex]
  const [ref, seen] = useInViewOnce<HTMLDivElement>(0.4)

  return (
    <section id={SECTIONS.pricing} aria-labelledby="pricing-title" className="overflow-x-clip bg-background px-5 py-16 md:px-10 md:py-24">
      <div className="mx-auto max-w-[1180px]">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[640px]">
            <Title id="pricing-title" className="text-[30px] font-normal leading-[1.15] text-foreground md:text-[40px]">
              See the price before you book
            </Title>
            <p className="mt-3 text-body text-muted-foreground">
              Each practitioner sets their own price. You see the full cost before you pay.
            </p>
          </div>

          {/* Plan switch */}
          <div role="tablist" aria-label="Type of booking" className="inline-flex shrink-0 self-start rounded-btn bg-card p-1 md:self-auto">
            {plans.map((p, i) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                id={`plan-tab-${p.id}`}
                aria-selected={p.id === plan.id}
                aria-controls="plan-panel"
                onClick={() => setPlanIndex(i)}
                className={`h-9 rounded-btn px-4 text-small font-medium transition-colors duration-200 ${
                  p.id === plan.id ? 'raised text-brand-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* key remounts the timeline on a plan change, so it draws again */}
        <div
          ref={ref}
          key={plan.id}
          id="plan-panel"
          role="tabpanel"
          aria-labelledby={`plan-tab-${plan.id}`}
          className={`mt-12 md:mt-20 ${seen ? 'is-drawn' : ''}`}
        >
          <TimelineRow plan={plan} />
          <TimelineColumn plan={plan} />
        </div>

        <div className="mt-12 flex flex-col gap-6 border-t border-border pt-8 md:mt-16 lg:flex-row lg:items-center lg:justify-between">
          <p className="max-w-[56ch] text-small text-muted-foreground">
            Practitioner didn't show up, or the call broke? You get your money back or a free new session.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <RaisedButton href={findPractitionerHref()} iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
              Find a practitioner
            </RaisedButton>
            <OutlineButton href={ROUTES.refunds}>Read the refund policy</OutlineButton>
          </div>
        </div>
      </div>
    </section>
  )
}
