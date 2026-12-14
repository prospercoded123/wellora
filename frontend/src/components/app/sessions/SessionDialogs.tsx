import { useState } from 'react'
import { LockSimpleIcon } from '@phosphor-icons/react'
import Dialog from '../Dialog'
import OutlineButton from '../../OutlineButton'
import RaisedButton from '../../RaisedButton'
import { sampleSlots } from '@/data/sampleDashboard'
import { REFUND_NOTICE_HOURS, refundsInFull, type Session } from '@/lib/booking'
import { shortDay, time, TIME_ZONE_LABEL } from '@/lib/dates'
import { naira } from '@/lib/format'

// Copy: docs/design/copy/client/05-sessions.md

const who = (s: Session) => `${s.practitionerName}, ${shortDay(s.startsAt)}, ${time(s.startsAt)} ${TIME_ZONE_LABEL}`

type Props = { session: Session; onClose: () => void }

export function CancelDialog({ session, onClose, onConfirm }: Props & { onConfirm: () => void }) {
  return (
    <Dialog title="Cancel this session?" onClose={onClose}>
      <div className="px-6 pb-6">
        <p className="mt-1 text-small text-muted-foreground">{who(session)}</p>
        <p className="mt-4 rounded-input bg-brand-tint p-4 text-[15px]">
          {refundsInFull(session)
            ? `You'll get a full refund of ${naira(session.feeKobo / 100)} to the card you paid with.`
            : `This session starts in less than ${REFUND_NOTICE_HOURS} hours, so there's no refund.`}
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <OutlineButton onClick={onConfirm} className="justify-center !border-danger">
            Yes, cancel session
          </OutlineButton>
          <RaisedButton onClick={onClose} className="justify-center">
            Keep session
          </RaisedButton>
        </div>
      </div>
    </Dialog>
  )
}

export function RescheduleDialog({ session, onClose, onConfirm }: Props & { onConfirm: (startsAt: Date) => void }) {
  const [picked, setPicked] = useState<Date | null>(null)

  return (
    <Dialog title="Pick a new time" onClose={onClose}>
      <div className="px-6 pb-6">
        <p className="mt-1 text-small text-muted-foreground">{who(session)}</p>
        <div role="group" aria-label="Free times" className="mt-4 grid grid-cols-2 gap-2">
          {sampleSlots.map(slot => {
            const on = picked === slot
            return (
              <button
                key={slot.getTime()}
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(slot)}
                className={`rounded-input border px-3 py-2 text-left text-small ${on ? 'raised border-transparent text-brand-foreground' : 'border-border hover:border-foreground/40'}`}
              >
                <span className="block font-medium">{shortDay(slot)}</span>
                {time(slot)} {TIME_ZONE_LABEL}
              </button>
            )
          })}
        </div>
        <p className="mt-4 flex gap-2 text-small text-muted-foreground">
          <LockSimpleIcon size={16} className="mt-0.5 shrink-0" aria-hidden />
          Moving it {REFUND_NOTICE_HOURS} hours or more before is free.
        </p>
        <RaisedButton disabled={!picked} onClick={() => picked && onConfirm(picked)} className="mt-5 w-full justify-center disabled:opacity-50">
          Move session
        </RaisedButton>
      </div>
    </Dialog>
  )
}
