import { useState } from 'react'
import { sampleSessions } from '@/data/sampleDashboard'
import { BOOKING_STATUS, isUpcoming, type Session } from '@/lib/booking'
import { shortDay, time } from '@/lib/dates'

/** The client's sessions and the two changes they can make. Wire the API calls in here. */
export function useSessions() {
  const [sessions, setSessions] = useState(sampleSessions)
  const [notice, setNotice] = useState('')

  const update = (id: string, patch: Partial<Session>) => setSessions(list => list.map(s => (s.id === id ? { ...s, ...patch } : s)))

  const cancel = (session: Session) => {
    update(session.id, { status: BOOKING_STATUS.cancelled })
    setNotice("Your session is cancelled. We've emailed you the details.")
  }

  const reschedule = (session: Session, startsAt: Date) => {
    const length = session.endsAt.getTime() - session.startsAt.getTime()
    update(session.id, { startsAt, endsAt: new Date(startsAt.getTime() + length) })
    setNotice(`Your session is now ${shortDay(startsAt)} at ${time(startsAt)}.`)
  }

  const next = sessions.filter(s => isUpcoming(s)).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0]

  return { sessions, next, notice, cancel, reschedule }
}
