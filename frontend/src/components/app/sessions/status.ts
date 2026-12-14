import { BOOKING_STATUS, type BookingStatus } from '@/lib/booking'

/** How a session's state reads: its word, the ring around its day and its dot. In order of importance. */
export type Tone = { key: string; label: string; ring: string; dot: string }

export const TONES = {
  upcoming: { key: 'upcoming', label: 'Upcoming', ring: 'border-link', dot: 'bg-link' },
  missed: { key: 'missed', label: 'Missed', ring: 'border-danger', dot: 'bg-danger' },
  completed: { key: 'completed', label: 'Completed', ring: 'border-positive', dot: 'bg-positive' },
  cancelled: { key: 'cancelled', label: 'Cancelled', ring: 'border-subtle border-dashed', dot: 'bg-subtle' },
} satisfies Record<string, Tone>

export const toneOf = (status: BookingStatus): Tone => {
  if (status === BOOKING_STATUS.completed) return TONES.completed
  if (status === BOOKING_STATUS.noShow) return TONES.missed
  // A session a fault ended keeps its own words but counts as missed in the calendar.
  if (status === BOOKING_STATUS.technicalFailure || status === BOOKING_STATUS.needsReview) return { ...TONES.missed, label: 'Cut short' }
  if (status === BOOKING_STATUS.cancelled) return TONES.cancelled
  return TONES.upcoming
}
