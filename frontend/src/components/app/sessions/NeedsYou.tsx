import { StarIcon, WarningCircleIcon } from '@phosphor-icons/react'
import type { AllHandlers } from './SessionControls'
import { BOOKING_STATUS, type Session } from '@/lib/booking'
import { shortDay } from '@/lib/dates'
import { smallOutline } from '@/lib/styles'

/** Only what is waiting on the client: a failed session to settle, or a session to rate. */
export default function NeedsYou({ sessions, handlers }: { sessions: Session[]; handlers: AllHandlers }) {
  const failed = sessions.filter(s => s.status === BOOKING_STATUS.technicalFailure && !s.refund)
  const unrated = sessions.filter(s => s.status === BOOKING_STATUS.completed && !s.rating)
  if (!failed.length && !unrated.length) return null

  return (
    <ul aria-label="Needs you" className="mt-3 flex flex-col gap-2">
      {failed.map(s => (
        <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-tile border border-warning/60 bg-card px-4 py-2.5">
          <WarningCircleIcon size={20} className="shrink-0 text-warning" aria-hidden />
          <p className="min-w-0 flex-1 basis-60 text-small">
            Your session with {s.practitionerName} on {shortDay(s.startsAt)} was cut short by a technical fault.
          </p>
          <span className="flex gap-2">
            <button type="button" onClick={() => handlers.onTakeRefund(s)} className={smallOutline}>
              Refund me
            </button>
            <button type="button" onClick={() => handlers.onReschedule(s)} className={smallOutline}>
              Rebook for free
            </button>
          </span>
        </li>
      ))}
      {unrated.map(s => (
        <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-tile border border-border bg-card px-4 py-2.5">
          <StarIcon size={20} className="shrink-0 text-link" aria-hidden />
          <p className="min-w-0 flex-1 basis-60 text-small">
            How was your session with {s.practitionerName} on {shortDay(s.startsAt)}?
          </p>
          <button type="button" onClick={() => handlers.onRate(s)} className={smallOutline}>
            Rate
          </button>
        </li>
      ))}
    </ul>
  )
}
