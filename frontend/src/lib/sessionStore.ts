import { BOOKING_STATUS, isUpcoming, REFUND_STATUS, type Session } from './booking'
import { createStore } from './createStore'
import { sampleSessions } from '@/data/sampleDashboard'

/* The client's sessions and what they can change, shared by Home and Sessions. Wire the API in here. */

const DATE_FIELDS = ['startsAt', 'endsAt']
const store = createStore<Session[]>('wellora-sessions', () => sampleSessions, (key, value) =>
  DATE_FIELDS.includes(key) ? new Date(value as string) : value,
)

const update = (id: string, patch: Partial<Session>) => store.set(store.get().map(s => (s.id === id ? { ...s, ...patch } : s)))

export const useSessions = store.use
export const addSession = (session: Session) => store.set([...store.get(), session])

export const nextSession = (sessions: Session[]) => sessions.filter(s => isUpcoming(s)).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0]

export const cancelSession = (s: Session) => update(s.id, { status: BOOKING_STATUS.cancelled })

/** Also how a session that failed is booked again for free (FR-27): it goes back to confirmed. */
export function moveSession(s: Session, startsAt: Date) {
  const length = s.endsAt.getTime() - s.startsAt.getTime()
  update(s.id, { startsAt, endsAt: new Date(startsAt.getTime() + length), status: BOOKING_STATUS.confirmed })
}

export const rateSession = (s: Session, rating: number) => update(s.id, { rating })

export const askRefund = (s: Session) => update(s.id, { refund: REFUND_STATUS.underReview })

/** A failed session's refund needs no review (FR-27). */
export const takeRefund = (s: Session) => update(s.id, { refund: REFUND_STATUS.approved })
