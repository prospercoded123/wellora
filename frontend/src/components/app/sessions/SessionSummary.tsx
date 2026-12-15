import type { ReactNode } from 'react'
import { toneOf } from './status'
import type { Session } from '@/lib/booking'
import { time, TIME_ZONE_LABEL } from '@/lib/dates'

/** Who and when, for the day popover. */
/** `action` sits beside the status; `below` sits under it. */
export default function SessionSummary({ session, action, below }: { session: Session; action?: ReactNode; below?: ReactNode }) {
  const tone = toneOf(session.status)
  return (
    <div>
      <div className="flex items-center gap-3">
        <img src={session.photo} alt="" className="size-11 rounded-full object-cover object-top" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium">{session.practitionerName}</p>
          <p className="text-small text-muted-foreground">{session.serviceName}</p>
        </div>
        <div className="flex flex-col items-end gap-2 self-start">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 text-caption font-medium text-muted-foreground">
              <span aria-hidden className={`size-2 rounded-full ${tone.dot}`} />
              {tone.label}
            </span>
            {action}
          </div>
          {below}
        </div>
      </div>
      <p className="mt-2 text-small">
        {time(session.startsAt)} - {time(session.endsAt)} {TIME_ZONE_LABEL}
      </p>
    </div>
  )
}
