import PastActions from './PastActions'
import SessionActions from './SessionActions'
import type { SessionHandlers } from './SessionActions'
import type { PastHandlers } from './useSessionDialogs'
import { isUpcoming, type Session } from '@/lib/booking'

export type AllHandlers = SessionHandlers & PastHandlers

/** The right buttons for a session: join, move and cancel while it's coming, the rest after. */
export default function SessionControls({ session, handlers, className = '' }: { session: Session; handlers: AllHandlers; className?: string }) {
  if (!isUpcoming(session)) return <PastActions session={session} {...handlers} className={className} />
  return <SessionActions session={session} {...handlers} className={className} />
}
