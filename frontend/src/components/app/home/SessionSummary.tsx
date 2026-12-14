import { toneOf } from './status'
import type { Session } from '@/lib/booking'
import { minutesBetween, shortDay, time, TIME_ZONE_LABEL } from '@/lib/dates'
import { naira } from '@/lib/format'

/** Everything about one session, for the day popover. */
export default function SessionSummary({ session }: { session: Session }) {
  const tone = toneOf(session.status)
  const rows = [
    ['Date', shortDay(session.startsAt)],
    ['Time', `${time(session.startsAt)} - ${time(session.endsAt)} ${TIME_ZONE_LABEL}`],
    ['Length', `${minutesBetween(session.startsAt, session.endsAt)} minutes, video`],
    ['Fee', naira(session.feeKobo / 100)],
  ]

  return (
    <div>
      <div className="flex items-center gap-3">
        <img src={session.photo} alt="" className="size-11 rounded-full object-cover object-top" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium">{session.practitionerName}</p>
          <p className="text-small text-muted-foreground">{session.serviceName}</p>
        </div>
        <span className="flex items-center gap-1.5 self-start text-caption font-medium text-muted-foreground">
          <span aria-hidden className={`size-2 rounded-full ${tone.dot}`} />
          {tone.label}
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-[64px_1fr] gap-y-1 text-small">
        {rows.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-muted-foreground">{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
