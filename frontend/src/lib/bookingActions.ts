import { BOOKING_STATUS, type Session } from './booking'
import { startChat } from './chatStore'
import type { Practitioner, ServiceOffer } from './directory'
import { ONLINE_TEST, SERVICE_NAMES } from './services'
import { addSession } from './sessionStore'
import { addTest } from './testStore'
import { TIME_ZONE } from './dates'

/** The booking as a session, so the review, receipt and calendar all read one shape. */
export const draftSession = (person: Practitioner, offer: ServiceOffer, startsAt: Date): Session => ({
  id: `b${Date.now().toString(36)}`,
  status: BOOKING_STATUS.confirmed,
  startsAt,
  endsAt: new Date(startsAt.getTime() + offer.durationMinutes * 60_000),
  practitionerName: person.name,
  serviceName: SERVICE_NAMES[offer.type],
  feeKobo: offer.feeKobo,
  timezone: TIME_ZONE,
  photo: person.photo,
})

/** After a verified payment: the session or test appears, and the chat with them opens (FR-29). */
export function confirmBooking(person: Practitioner, offer: ServiceOffer, session: Session) {
  if (offer.type === ONLINE_TEST) addTest(person.name)
  else addSession(session)
  startChat({ id: person.id, name: person.name, profession: person.profession, photo: person.photo })
}
