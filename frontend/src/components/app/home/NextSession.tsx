import { ArrowRightIcon, ShieldCheckIcon } from '@phosphor-icons/react'
import SessionActions, { type SessionHandlers } from './SessionActions'
import RaisedButton from '../../RaisedButton'
import ThemedIllustration from '../../ThemedIllustration'
import armchairsDark from '@/assets/illustrations/talking-armchairs-dark.webp'
import armchairsLight from '@/assets/illustrations/talking-armchairs.webp'
import type { Session } from '@/lib/booking'
import { relativeDay, time, TIME_ZONE_LABEL } from '@/lib/dates'
import { ROUTES } from '@/lib/routes'

/** The next session, or a way to book one. */
export default function NextSession({ session, ...handlers }: SessionHandlers & { session?: Session }) {
  if (!session)
    return (
      <div className="flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:text-left">
        <ThemedIllustration dark={armchairsDark} light={armchairsLight} alt="" width={700} height={500} className="h-auto w-full max-w-[200px]" />
        <div>
          <h2 className="text-h3 font-normal">No sessions booked</h2>
          <p className="mt-1 text-[15px] text-muted-foreground">When you book one, it'll show up here.</p>
          <RaisedButton href={ROUTES.find} className="mt-4" iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
            Find a practitioner
          </RaisedButton>
        </div>
      </div>
    )

  return (
    <div className="p-5 md:p-6">
      <h2 className="text-small text-muted-foreground">Your next session</h2>
      <p className="mt-1 text-[24px] leading-tight">
        {relativeDay(session.startsAt)}, {time(session.startsAt)} <span className="text-small text-muted-foreground">{TIME_ZONE_LABEL}</span>
      </p>
      <div className="mt-4 flex items-center gap-3">
        <img src={session.photo} alt="" className="size-12 rounded-full object-cover object-top" />
        <div>
          <p className="text-[17px] font-medium">{session.practitionerName}</p>
          <p className="text-small text-muted-foreground">{session.serviceName}</p>
        </div>
      </div>
      <SessionActions session={session} {...handlers} className="mt-5" />
      <p className="mt-4 flex gap-2 border-t border-border pt-4 text-small text-muted-foreground">
        <ShieldCheckIcon size={18} className="mt-0.5 shrink-0 text-positive" aria-hidden />
        Your camera and mic are only used during the session. Nothing is recorded.
      </p>
    </div>
  )
}
