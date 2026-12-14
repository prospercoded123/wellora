import { useState } from 'react'
import { ArrowRightIcon, CalendarPlusIcon, ChatCircleIcon, CheckIcon, CircleNotchIcon, ClockIcon, ReceiptIcon, XIcon } from '@phosphor-icons/react'
import { ReceiptDialog } from '../app/sessions/PastDialogs'
import OutlineButton from '../OutlineButton'
import RaisedButton from '../RaisedButton'
import type { Session } from '@/lib/booking'
import { chatHref, slug } from '@/lib/chat'
import { dayKey, longDay, time, TIME_ZONE_LABEL } from '@/lib/dates'
import { downloadText } from '@/lib/download'
import { PAY_OUTCOMES, type PayOutcome } from '@/lib/payment'
import { ROUTES, SESSION_TABS, sessionsTabHref } from '@/lib/routes'

// Copy: docs/design/copy/client/04-booking-payment.md

const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '')

const addToCalendar = (session: Session) =>
  downloadText(`wellora-${session.id}.ics`, [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wellora//EN',
    'BEGIN:VEVENT',
    `UID:${session.id}@wellora`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(session.startsAt)}`,
    `DTEND:${stamp(session.endsAt)}`,
    'SUMMARY:Wellora session',
    'END:VEVENT',
    'END:VCALENDAR',
  ])

function Badge({ icon: BadgeIcon, className }: { icon: typeof CheckIcon; className: string }) {
  return (
    <span className={`pop-in mx-auto grid size-14 place-items-center rounded-full ${className}`}>
      <BadgeIcon size={26} weight="bold" aria-hidden />
    </span>
  )
}

/** Taking the client to Paystack. */
export function Paying() {
  return (
    <div role="status" className="py-10 text-center">
      <CircleNotchIcon size={36} className="mx-auto animate-spin text-link" aria-hidden />
      <p className="mt-4 text-[15px]">Taking you to Paystack to pay securely. Please don't close this page.</p>
    </div>
  )
}

type PayResultProps = { outcome: PayOutcome; session: Session; isTest: boolean; holdMinutes: number; onRetry: () => void; onPickAgain: () => void }

/** Step 3: booked, or what went wrong and what to do about it. */
export default function PayResult({ outcome, session, isTest, holdMinutes, onRetry, onPickAgain }: PayResultProps) {
  const [receipt, setReceipt] = useState(false)

  if (outcome === PAY_OUTCOMES.success)
    return (
      <div className="text-center">
        <Badge icon={CheckIcon} className="bg-accent text-white" />
        <h2 className="mt-4 text-[24px] font-normal">You're booked</h2>
        <p className="mt-2 text-[15px] text-muted-foreground">
          {session.serviceName} with {session.practitionerName}, {longDay(dayKey(session.startsAt))} at {time(session.startsAt)} {TIME_ZONE_LABEL}. We've emailed you a receipt and the details.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <RaisedButton href={isTest ? sessionsTabHref(SESSION_TABS.tests) : ROUTES.sessions} className="justify-center" iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
            {isTest ? 'Go to my tests' : 'View my sessions'}
          </RaisedButton>
          <OutlineButton href={chatHref(slug(session.practitionerName))} className="justify-center">
            <ChatCircleIcon size={16} aria-hidden />
            Message {session.practitionerName.split(' ')[0]}
          </OutlineButton>
          <div className="grid grid-cols-2 gap-2">
            <OutlineButton onClick={() => addToCalendar(session)} className="justify-center !px-3 !text-small">
              <CalendarPlusIcon size={16} aria-hidden />
              Add to calendar
            </OutlineButton>
            <OutlineButton onClick={() => setReceipt(true)} className="justify-center !px-3 !text-small">
              <ReceiptIcon size={16} aria-hidden />
              Receipt
            </OutlineButton>
          </div>
          {!isTest && (
            <a href={sessionsTabHref(SESSION_TABS.regular)} className="mt-1 text-small font-medium text-link hover:underline">
              Make it a regular session
            </a>
          )}
        </div>
        {receipt && <ReceiptDialog session={session} onClose={() => setReceipt(false)} />}
      </div>
    )

  const problems = {
    [PAY_OUTCOMES.failed]: { icon: XIcon, title: 'Payment failed', text: "That payment didn't go through. You haven't been charged. Try again, or use a different card.", action: 'Try again', run: onRetry },
    [PAY_OUTCOMES.closed]: { icon: XIcon, title: 'Payment closed', text: `You closed the payment page. Your time is held for ${holdMinutes} more minutes.`, action: 'Pay now', run: onRetry },
    [PAY_OUTCOMES.pending]: { icon: ClockIcon, title: 'Payment pending', text: "We're still waiting to hear from your bank. Don't pay again. We'll email you as soon as it's confirmed.", action: null, run: onRetry },
    [PAY_OUTCOMES.taken]: { icon: ClockIcon, title: 'That time just went', text: 'Someone just booked that time. Pick another one.', action: 'See other times', run: onPickAgain },
  }
  const problem = problems[outcome]

  return (
    <div role="alert" className="text-center">
      <Badge icon={problem.icon} className="border border-border" />
      <h2 className="mt-4 text-[24px] font-normal">{problem.title}</h2>
      <p className="mt-2 text-[15px] text-muted-foreground">{problem.text}</p>
      <div className="mt-6 flex flex-col gap-2">
        {problem.action && (
          <RaisedButton onClick={problem.run} className="justify-center">
            {problem.action}
          </RaisedButton>
        )}
        <OutlineButton href={problem.action ? ROUTES.help : ROUTES.sessions} className="justify-center">
          {problem.action ? 'Get help' : 'Go to my sessions'}
        </OutlineButton>
      </div>
    </div>
  )
}
