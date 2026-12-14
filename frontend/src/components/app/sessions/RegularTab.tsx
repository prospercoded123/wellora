import { useState } from 'react'
import { ArrowRightIcon, CreditCardIcon, PauseIcon, PencilSimpleIcon, PlayIcon, XCircleIcon } from '@phosphor-icons/react'
import ScheduleDialog from './ScheduleDialog'
import SessionList from './SessionList'
import type { AllHandlers } from './SessionControls'
import Dialog from '../Dialog'
import OutlineButton from '../../OutlineButton'
import RaisedButton from '../../RaisedButton'
import { isUpcoming, type Session } from '@/lib/booking'
import { dayKey, longDay } from '@/lib/dates'
import { naira } from '@/lib/format'
import { smallOutline } from '@/lib/styles'
import { FREQUENCY_LABELS, nextCharge, SCHEDULE_STATUS, updateSchedule, useSchedule, WEEKDAY_NAMES } from '@/lib/scheduleStore'

// Copy: docs/design/copy/client/08-recurring.md

// TODO: cards are changed on Paystack; wire its checkout here.
const UPDATE_CARD_HREF = '#update-card'

/** The client's regular sessions: what's next, what it costs, and how to pause, change or stop. */
export default function RegularTab({ sessions, handlers }: { sessions: Session[]; handlers: AllHandlers }) {
  const schedule = useSchedule()
  const [editing, setEditing] = useState(false)
  const [stopping, setStopping] = useState(false)
  const booked = sessions.filter(s => s.scheduleId === schedule.id && isUpcoming(s)).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
  const charge = nextCharge(schedule)
  const cancelled = schedule.status === SCHEDULE_STATUS.cancelled
  const paused = schedule.status === SCHEDULE_STATUS.paused

  const rows = [
    ['Days and times', schedule.slots.map(slot => `${WEEKDAY_NAMES[slot.weekday]}s ${slot.time}`).join(', ')],
    ['How often', FREQUENCY_LABELS[schedule.frequency]],
    ['Next charge', paused ? 'None while paused' : `${naira(charge.amountKobo / 100)} on ${longDay(charge.chargeOn > dayKey(new Date()) ? charge.chargeOn : dayKey(new Date()))}`],
    ['Card', `${schedule.cardBrand} ending ${schedule.cardLast4}`],
  ]

  return (
    <div className="flex flex-col gap-3">
      <section aria-label="Your regular sessions" className="rounded-card bg-card p-4 ring-1 ring-foreground/10">
        <div className="flex items-center gap-3">
          <img src={schedule.photo} alt="" className="size-11 rounded-full object-cover object-top" />
          <h3 className="text-[17px] font-medium">Regular sessions with {schedule.practitionerName}</h3>
        </div>

        {cancelled ? (
          <>
            <p className="mt-3 text-small text-muted-foreground">You've cancelled regular sessions. There are no future charges.</p>
            <RaisedButton onClick={() => setEditing(true)} className="mt-3" iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
              Start again
            </RaisedButton>
          </>
        ) : (
          <>
            {paused && <p className="mt-3 rounded-input border border-border px-3 py-2 text-small">Your regular sessions are paused. Resume when you're ready.</p>}
            <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
              {rows.map(([term, value]) => (
                <div key={term}>
                  <dt className="text-caption text-subtle">{term}</dt>
                  <dd className="text-[15px]">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              <button type="button" className={smallOutline} onClick={() => updateSchedule({ status: paused ? SCHEDULE_STATUS.active : SCHEDULE_STATUS.paused })}>
                {paused ? <PlayIcon size={16} aria-hidden /> : <PauseIcon size={16} aria-hidden />}
                {paused ? 'Resume' : 'Pause'}
              </button>
              <button type="button" className={smallOutline} onClick={() => setEditing(true)}>
                <PencilSimpleIcon size={16} aria-hidden />
                Change days or times
              </button>
              <a href={UPDATE_CARD_HREF} className={smallOutline}>
                <CreditCardIcon size={16} aria-hidden />
                Update card
              </a>
              <button type="button" className={`${smallOutline} hover:!border-danger`} onClick={() => setStopping(true)}>
                <XCircleIcon size={16} aria-hidden />
                Cancel regular sessions
              </button>
            </div>
          </>
        )}
      </section>

      {booked.length > 0 && (
        <>
          <h3 className="mt-2 text-small font-medium text-muted-foreground">Already booked and paid</h3>
          <SessionList sessions={booked} handlers={handlers} empty="" />
        </>
      )}

      {editing && <ScheduleDialog schedule={schedule} starting={cancelled} onClose={() => setEditing(false)} />}
      {stopping && (
        <Dialog title="Cancel regular sessions?" onClose={() => setStopping(false)}>
          <div className="px-6 pb-6">
            <p className="mt-2 text-[15px]">Cancelling stops all future charges right away. Sessions you've already paid for stay booked unless you cancel them one by one.</p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <OutlineButton
                className="justify-center !border-danger"
                onClick={() => {
                  updateSchedule({ status: SCHEDULE_STATUS.cancelled })
                  setStopping(false)
                }}
              >
                Yes, cancel
              </OutlineButton>
              <RaisedButton onClick={() => setStopping(false)} className="justify-center">
                Keep them
              </RaisedButton>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  )
}
