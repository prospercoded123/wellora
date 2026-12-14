/*
 * Booking states and the client's cancel, reschedule and join rules.
 * Statuses mirror BookingStatus in backend/src/bookings/booking.schema.ts.
 * Rules: PRD FR-16 and FR-24, refund policy (under 24 hours there is no refund and no free reschedule).
 */

export const BOOKING_STATUS = {
  held: 'held',
  awaitingPayment: 'awaiting_payment',
  confirmed: 'confirmed',
  cancelled: 'cancelled',
  completed: 'completed',
  noShow: 'no_show',
  technicalFailure: 'technical_failure',
  needsReview: 'needs_review',
} as const

export type BookingStatus = (typeof BOOKING_STATUS)[keyof typeof BOOKING_STATUS]

export const REFUND_NOTICE_HOURS = 24
export const JOIN_OPENS_MINUTES = 10
export const JOIN_CLOSES_MINUTES = 15

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** The shape GET /v1/clients/me/sessions returns (dates parsed), plus the practitioner's photo for display. */
export type Session = {
  id: string
  status: BookingStatus
  startsAt: Date
  endsAt: Date
  practitionerName: string
  serviceName: string
  feeKobo: number
  timezone: string
  photo: string
  /** Set on sessions booked by a regular schedule. */
  scheduleId?: string
  /** The client's rating, 1 to 5 stars, editable for 14 days (FR-57). */
  rating?: number
  refund?: RefundStatus
}

export const REFUND_STATUS = { underReview: 'under_review', approved: 'approved' } as const
export type RefundStatus = (typeof REFUND_STATUS)[keyof typeof REFUND_STATUS]

const UPCOMING: BookingStatus[] = [BOOKING_STATUS.held, BOOKING_STATUS.awaitingPayment, BOOKING_STATUS.confirmed]

export const isUpcoming = (s: Session, now = new Date()) => UPCOMING.includes(s.status) && s.endsAt > now

const enoughNotice = (s: Session, now: Date) => s.startsAt.getTime() - now.getTime() >= REFUND_NOTICE_HOURS * HOUR

/** `reason` says why an action is off, so a disabled button never leaves the reader guessing. */
export type Rule = { allowed: boolean; reason?: string }

export function cancelRule(s: Session, now = new Date()): Rule {
  if (s.status === BOOKING_STATUS.cancelled) return { allowed: false, reason: 'Already cancelled' }
  if (!isUpcoming(s, now) || s.startsAt <= now) return { allowed: false, reason: 'This session has passed' }
  return { allowed: true }
}

export function rescheduleRule(s: Session, now = new Date()): Rule {
  const cancel = cancelRule(s, now)
  if (!cancel.allowed) return cancel
  if (s.status !== BOOKING_STATUS.confirmed) return { allowed: false, reason: 'Pay for the session first' }
  if (!enoughNotice(s, now)) return { allowed: false, reason: `Less than ${REFUND_NOTICE_HOURS} hours away` }
  return { allowed: true }
}

/** What cancelling would pay back, said before the client confirms (FR-16). */
export const refundsInFull = (s: Session, now = new Date()) => enoughNotice(s, now)

export const joinOpensAt = (s: Session) => new Date(s.startsAt.getTime() - JOIN_OPENS_MINUTES * MINUTE)

export function canJoin(s: Session, now = new Date()) {
  const closes = s.endsAt.getTime() + JOIN_CLOSES_MINUTES * MINUTE
  return s.status === BOOKING_STATUS.confirmed && now >= joinOpensAt(s) && now.getTime() <= closes
}

/** A refund request about a session that has happened must arrive within the refund window (FR-84). */
export function canAskRefund(s: Session, windowDays: number, now = new Date()) {
  const closes = s.endsAt.getTime() + windowDays * 24 * HOUR
  return !s.refund && s.status !== BOOKING_STATUS.cancelled && s.endsAt <= now && now.getTime() <= closes
}

export const wasCharged = (s: Session) => s.status !== BOOKING_STATUS.held && s.status !== BOOKING_STATUS.awaitingPayment
