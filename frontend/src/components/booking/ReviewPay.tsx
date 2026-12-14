import { useState, type FormEvent } from 'react'
import { ClockIcon, LockSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Checkbox } from '../auth/fields'
import OutlineButton from '../OutlineButton'
import RaisedButton from '../RaisedButton'
import type { Session } from '@/lib/booking'
import { clock } from '@/lib/chat'
import { dayKey, longDay, time, TIME_ZONE_LABEL } from '@/lib/dates'
import { naira } from '@/lib/format'
import { ROUTES } from '@/lib/routes'

// Copy: docs/design/copy/client/04-booking-payment.md

type ReviewPayProps = {
  session: Session
  isTest: boolean
  /** Seconds left on the 10 minute hold. */
  holdLeft: number
  /** One of the client's own sessions at an overlapping time (FR-90). */
  clash?: Session
  onBack: () => void
  onPay: () => void
}

/** Step 2: everything known before money moves (FR-13): time, total, refund rule and consent. */
export default function ReviewPay({ session, isTest, holdLeft, clash, onBack, onPay }: ReviewPayProps) {
  const [agreed, setAgreed] = useState(false)
  const firstName = session.practitionerName.split(' ')[0]
  const total = naira(session.feeKobo / 100)
  const minutes = Math.round((session.endsAt.getTime() - session.startsAt.getTime()) / 60_000)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (agreed) onPay()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p role="timer" className="flex items-center gap-2 text-small text-muted-foreground">
        <ClockIcon size={16} aria-hidden />
        We're holding this time for you for {clock(holdLeft)}.
      </p>

      <div className="flex gap-3">
        <img src={session.photo} alt="" className="size-12 rounded-full object-cover object-top" />
        <p className="text-[15px]">
          {session.serviceName} with {session.practitionerName}.
          <span className="block text-muted-foreground">
            {longDay(dayKey(session.startsAt))}, {time(session.startsAt)} {TIME_ZONE_LABEL}. {minutes} minutes {isTest ? 'online' : 'on video, here on Wellora'}.
          </span>
        </p>
      </div>

      {clash && (
        <p role="alert" className="flex gap-2 rounded-input border border-warning/60 p-3 text-small">
          <WarningCircleIcon size={18} className="shrink-0 text-warning" aria-hidden />
          You already have a session with {clash.practitionerName} at {time(clash.startsAt)} that day. You can pick another time or continue anyway.
        </p>
      )}

      <div className="rounded-input bg-brand-tint p-4">
        <p className="flex justify-between text-[17px] font-medium">
          <span>Total</span>
          <span>{total}</span>
        </p>
        <p className="mt-2 text-small text-muted-foreground">
          Cancel 24 hours or more before for a full refund. Less than 24 hours before, there's no refund.{' '}
          <a href={ROUTES.refunds} target="_blank" className="font-medium text-link underline">
            Full refund policy
          </a>
        </p>
      </div>

      <Checkbox checked={agreed} onChange={e => setAgreed(e.target.checked)}>
        {isTest
          ? `I agree to the refund policy, to take this test on Wellora, and for ${firstName} to see and score my answers.`
          : "I agree to the refund policy and to a video session on Wellora. Sessions aren't recorded. You can turn your camera or microphone off at any time."}
      </Checkbox>
      <p className="-mt-2 text-caption text-muted-foreground">We share your first name and the session time with {firstName}. Nothing else from your account.</p>

      <RaisedButton type="submit" disabled={!agreed} className="w-full justify-center disabled:opacity-50" icon={<LockSimpleIcon size={16} aria-hidden />}>
        Pay {total}
      </RaisedButton>
      <OutlineButton onClick={onBack} className="justify-center">
        Go back
      </OutlineButton>
    </form>
  )
}
