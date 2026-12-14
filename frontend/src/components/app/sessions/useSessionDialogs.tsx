import { useState } from 'react'
import { RateDialog, ReceiptDialog, RefundDialog } from './PastDialogs'
import type { SessionHandlers } from './SessionActions'
import { CancelDialog, RescheduleDialog } from './SessionDialogs'
import { REPLY_WORKING_DAYS } from '@/data/policies/refundPolicy'
import type { Session } from '@/lib/booking'
import { shortDay, time } from '@/lib/dates'
import { naira } from '@/lib/format'
import { askRefund, cancelSession, moveSession, rateSession, takeRefund } from '@/lib/sessionStore'

const KINDS = { cancel: 'cancel', move: 'move', rate: 'rate', refund: 'refund', receipt: 'receipt' } as const
type Open = { kind: (typeof KINDS)[keyof typeof KINDS]; session: Session } | null

export type PastHandlers = {
  onRate: (session: Session) => void
  onRefund: (session: Session) => void
  onReceipt: (session: Session) => void
  onTakeRefund: (session: Session) => void
}

/**
 * Every session dialog in one place. A page gets the handlers for its buttons, the dialog to render
 * and a line saying what just changed.
 */
export function useSessionDialogs() {
  const [open, setOpen] = useState<Open>(null)
  const [notice, setNotice] = useState('')
  const close = () => setOpen(null)
  const ask = (kind: (typeof KINDS)[keyof typeof KINDS]) => (session: Session) => setOpen({ kind, session })
  const done = (message: string) => {
    setNotice(message)
    close()
  }

  const handlers: SessionHandlers & PastHandlers = {
    onCancel: ask(KINDS.cancel),
    onReschedule: ask(KINDS.move),
    onRate: ask(KINDS.rate),
    onRefund: ask(KINDS.refund),
    onReceipt: ask(KINDS.receipt),
    onTakeRefund: session => {
      takeRefund(session)
      setNotice(`Your refund of ${naira(session.feeKobo / 100)} is on its way to the card you paid with.`)
    },
  }

  const session = open?.session
  const dialogs = session && (
    <>
      {open.kind === KINDS.cancel && (
        <CancelDialog
          session={session}
          onClose={close}
          onConfirm={() => {
            cancelSession(session)
            done("Your session is cancelled. We've emailed you the details.")
          }}
        />
      )}
      {open.kind === KINDS.move && (
        <RescheduleDialog
          session={session}
          onClose={close}
          onConfirm={startsAt => {
            moveSession(session, startsAt)
            done(`Your session is now ${shortDay(startsAt)} at ${time(startsAt)}.`)
          }}
        />
      )}
      {open.kind === KINDS.rate && (
        <RateDialog
          session={session}
          onClose={close}
          onSend={rating => {
            rateSession(session, rating)
            done('Thank you. You can change your rating for 14 days.')
          }}
        />
      )}
      {open.kind === KINDS.refund && (
        <RefundDialog
          session={session}
          onClose={close}
          onSend={() => {
            askRefund(session)
            done(`Request sent. We'll reply within ${REPLY_WORKING_DAYS} working days.`)
          }}
        />
      )}
      {open.kind === KINDS.receipt && <ReceiptDialog session={session} onClose={close} />}
    </>
  )

  return { handlers, notice, dialogs }
}
