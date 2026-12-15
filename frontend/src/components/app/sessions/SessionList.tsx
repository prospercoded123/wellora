import MessageLink from './MessageLink'
import { RateButton } from './PastActions'
import SessionControls, { type AllHandlers } from './SessionControls'
import { toneOf } from './status'
import EmptyArt from '../EmptyArt'
import { isUpcoming, type Session } from '@/lib/booking'
import { shortDay, time, TIME_ZONE_LABEL } from '@/lib/dates'

/** Sessions as rows: when, who, state and what can be done. */
export default function SessionList({ sessions, handlers, empty }: { sessions: Session[]; handlers: AllHandlers; empty: string }) {
  if (!sessions.length)
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <EmptyArt className="max-w-[140px]" />
        <p className="mt-4 text-small text-muted-foreground">{empty}</p>
      </div>
    )

  return (
    <ul className="divide-y divide-border rounded-card bg-card ring-1 ring-foreground/10">
      {sessions.map(session => {
        const tone = toneOf(session.status)
        return (
          <li key={session.id} className="flex flex-col gap-2.5 p-3">
            {/* Who and when on the left; state and message at the top right */}
            <div className="flex items-start gap-3">
              <img src={session.photo} alt="" className="size-10 shrink-0 rounded-full object-cover object-top" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-medium leading-snug">{session.practitionerName}</p>
                    <p className="text-small text-muted-foreground">{session.serviceName}</p>
                  </div>
                  <div className="relative shrink-0">
                    <span className="flex h-8 items-center gap-1.5 text-caption font-medium text-muted-foreground">
                      <span aria-hidden className={`size-2 rounded-full ${tone.dot}`} />
                      {tone.label}
                    </span>
                    {/* Floats under the status, so it doesn't push the date down */}
                    <span className="absolute right-0 top-full">
                      <RateButton session={session} onRate={handlers.onRate} />
                    </span>
                  </div>
                  {isUpcoming(session) && <MessageLink name={session.practitionerName} />}
                </div>
                <p className="whitespace-nowrap text-small text-muted-foreground">
                  {shortDay(session.startsAt)}, {time(session.startsAt)} {TIME_ZONE_LABEL}
                </p>
              </div>
            </div>
            <SessionControls session={session} handlers={handlers} />
          </li>
        )
      })}
    </ul>
  )
}
