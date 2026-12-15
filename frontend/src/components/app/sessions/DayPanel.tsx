import MessageLink from './MessageLink'
import { RateButton } from './PastActions'
import SessionControls, { type AllHandlers } from './SessionControls'
import SessionSummary from './SessionSummary'
import { isUpcoming, type Session } from '@/lib/booking'
import { dayKey, longDay } from '@/lib/dates'

/** The picked day's sessions, beside the calendar (under it on phones). */
export default function DayPanel({ day, sessions, handlers }: { day: string; sessions: Session[]; handlers: AllHandlers }) {
  const list = sessions.filter(s => dayKey(s.startsAt) === day).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())

  return (
    <section aria-label={`Sessions on ${longDay(day)}`} aria-live="polite" className="rounded-card bg-card ring-1 ring-foreground/10">
      <h2 className="border-b border-border px-4 py-3 text-[15px] font-medium">{longDay(day)}</h2>
      {list.length ? (
        list.map(session => (
          <div key={session.id} className="step-swap border-b border-border p-4 last:border-b-0">
            <SessionSummary session={session} action={isUpcoming(session) && <MessageLink name={session.practitionerName} className="self-start" />} below={<RateButton session={session} onRate={handlers.onRate} />} />
            <SessionControls session={session} handlers={handlers} className="mt-3" />
          </div>
        ))
      ) : (
        <p className="px-4 py-6 text-small text-muted-foreground">Nothing booked on this day.</p>
      )}
    </section>
  )
}
