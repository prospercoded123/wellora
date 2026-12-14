import type { ReactNode } from 'react'
import { toneOf } from './status'
import type { Session } from '@/lib/booking'
import { time, TIME_ZONE_LABEL } from '@/lib/dates'

/** Who and when, for the day popover. */
export default function SessionSummary({ session, action }: { session: Session; action?: ReactNode }) {
  const tone = toneOf(session.status)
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
        {action}
      </div>
      <p className="mt-2 text-small">
        {time(session.startsAt)} - {time(session.endsAt)} {TIME_ZONE_LABEL}
      </p>
    </div>
  )
}
