import { samplePractitioners } from './samplePractitioners'
import { BOOKING_STATUS, type BookingStatus, type Session } from '@/lib/booking'
import { TIME_ZONE } from '@/lib/dates'

/*
 * Made-up client data for the dashboard until the API is wired (see frontend/gaps.md).
 * Times are set from today, so "upcoming" stays upcoming.
 */

export const CLIENT = { firstName: 'Ada', email: 'ada@example.com' }

const [adaeze, ibrahim, funmi] = samplePractitioners
const HOUR = 3_600_000

function session(id: string, person: typeof adaeze, hoursFromNow: number, status: BookingStatus): Session {
  const startsAt = new Date(Math.round((Date.now() + hoursFromNow * HOUR) / HOUR) * HOUR)
  return {
    id,
    status,
    startsAt,
    endsAt: new Date(startsAt.getTime() + 50 * 60_000),
    practitionerName: person.name,
    serviceName: person.profession === 'Psychologist' ? 'Talk therapy' : 'Occupational therapy',
    feeKobo: person.fee * 100,
    timezone: TIME_ZONE,
    photo: person.photo,
  }
}

export const sampleSessions: Session[] = [
  session('s1', funmi, -11 * 24, BOOKING_STATUS.noShow),
  session('s2', adaeze, -6 * 24, BOOKING_STATUS.completed),
  session('s3', ibrahim, -2 * 24, BOOKING_STATUS.cancelled),
  session('s4', adaeze, 20, BOOKING_STATUS.confirmed),
  session('s5', ibrahim, 6 * 24, BOOKING_STATUS.confirmed),
  session('s6', adaeze, 13 * 24, BOOKING_STATUS.confirmed),
]

export const sampleMessages = [
  { id: 'm1', name: adaeze.name, photo: adaeze.photo, preview: 'See you tomorrow. Find a quiet spot if you can.', when: '1:20 pm', unread: true },
  { id: 'm2', name: ibrahim.name, photo: ibrahim.photo, preview: 'Thanks for the note. We can talk it through.', when: 'Mon', unread: false },
]

export const sampleNotifications = [
  { id: 'n1', title: 'Your session is tomorrow', detail: `With ${adaeze.name}`, when: '2 hours ago', unread: true },
  { id: 'n2', title: 'New message', detail: `${adaeze.name} sent you a message`, when: '3 hours ago', unread: true },
  { id: 'n3', title: 'Payment received', detail: 'Your receipt is ready', when: 'Yesterday', unread: false },
]

/** Free times offered when rescheduling: the next few weekdays. */
export const sampleSlots = [3, 4, 7].flatMap(days =>
  [9, 16].map(hour => {
    const date = new Date(Date.now() + days * 24 * HOUR)
    date.setHours(hour, 0, 0, 0)
    return date
  }),
)
