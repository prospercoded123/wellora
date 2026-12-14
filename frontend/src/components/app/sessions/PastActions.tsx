import { ArrowCounterClockwiseIcon, ArrowUUpLeftIcon, CalendarDotsIcon, ReceiptIcon, StarIcon, type Icon } from '@phosphor-icons/react'
import { MAX_STARS } from './StarRating'
import type { PastHandlers } from './useSessionDialogs'
import { REFUND_WINDOW_DAYS } from '@/data/policies/refundPolicy'
import { bookByName } from '@/lib/booking-routes'
import { smallOutline } from '@/lib/styles'
import { BOOKING_STATUS, canAskRefund, REFUND_STATUS, wasCharged, type Session } from '@/lib/booking'

function Action({ icon: ActionIcon, label, onClick }: { icon: Icon; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={smallOutline}>
      <ActionIcon size={16} aria-hidden />
      {label}
    </button>
  )
}

const REFUND_LABELS = { [REFUND_STATUS.underReview]: 'Refund under review', [REFUND_STATUS.approved]: 'Refund on its way' }

/** What can still be done with a session that's over: rate, refund, receipt, book again. */
export default function PastActions({ session, onRate, onRefund, onReceipt, className = '' }: PastHandlers & { session: Session; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {session.status === BOOKING_STATUS.completed && <Action icon={StarIcon} label={session.rating ? `Rated ${session.rating} of ${MAX_STARS}` : 'Rate'} onClick={() => onRate(session)} />}
      {canAskRefund(session, REFUND_WINDOW_DAYS) && <Action icon={ArrowCounterClockwiseIcon} label="Ask for a refund" onClick={() => onRefund(session)} />}
      {wasCharged(session) && <Action icon={ReceiptIcon} label="Receipt" onClick={() => onReceipt(session)} />}
      <a href={bookByName(session.practitionerName)} className={smallOutline}>
        {session.status === BOOKING_STATUS.cancelled ? <CalendarDotsIcon size={16} aria-hidden /> : <ArrowUUpLeftIcon size={16} aria-hidden />}
        Book again
      </a>
      {session.refund && <span className="text-caption font-medium text-muted-foreground">{REFUND_LABELS[session.refund]}</span>}
    </div>
  )
}
