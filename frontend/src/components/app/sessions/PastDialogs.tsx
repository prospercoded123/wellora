import { useState, type FormEvent } from 'react'
import { DownloadSimpleIcon, PaperPlaneRightIcon } from '@phosphor-icons/react'
import Dialog from '../Dialog'
import OutlineButton from '../../OutlineButton'
import RaisedButton from '../../RaisedButton'
import StarRating from './StarRating'
import { REPLY_WORKING_DAYS } from '@/data/policies/refundPolicy'
import type { Session } from '@/lib/booking'
import { dayKey, longDay, time, TIME_ZONE_LABEL } from '@/lib/dates'
import { downloadText } from '@/lib/download'
import { naira } from '@/lib/format'

// Copy: docs/design/copy/client/05-sessions.md and 09-reviews.md

const REVIEW_LIMIT = 1000
const field = 'mt-2 w-full rounded-input border border-border bg-muted p-3 text-[15px] text-foreground focus:border-link'

type Props = { session: Session; onClose: () => void }

export function RateDialog({ session, onClose, onSend }: Props & { onSend: (rating: number) => void }) {
  const [rating, setRating] = useState(session.rating ?? 0)

  return (
    <Dialog title="How was your session?" onClose={onClose}>
      <form
        className="px-6 pb-6"
        onSubmit={e => {
          e.preventDefault()
          if (rating) onSend(rating)
        }}
      >
        <p className="mt-1 text-small text-muted-foreground">With {session.practitionerName}. Your rating is shown without your name.</p>
        <div className="mt-3">
          <StarRating value={rating} onChange={setRating} />
        </div>
        <label className="mt-4 block text-small font-medium">
          Write a review (optional)
          <span className="mt-1 block font-normal text-muted-foreground">Don't include your name, health details or what was said. Reviews are public.</span>
          <textarea rows={3} maxLength={REVIEW_LIMIT} className={field} />
        </label>
        <div className="mt-5 flex justify-end gap-3">
          <OutlineButton onClick={onClose}>Not now</OutlineButton>
          <RaisedButton type="submit" disabled={!rating} className="disabled:opacity-50">
            Send rating
          </RaisedButton>
        </div>
      </form>
    </Dialog>
  )
}

export function RefundDialog({ session, onClose, onSend }: Props & { onSend: () => void }) {
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSend()
  }

  return (
    <Dialog title="Ask for a refund" onClose={onClose}>
      <form onSubmit={submit} className="px-6 pb-6">
        <p className="mt-1 text-small text-muted-foreground">
          {naira(session.feeKobo / 100)} for your session with {session.practitionerName}. A person on our team will read it and reply within {REPLY_WORKING_DAYS} working days.
        </p>
        <label className="mt-4 block text-small font-medium">
          What happened?
          <span className="mt-1 block font-normal text-muted-foreground">Please don't include health details or what was said in your session.</span>
          <textarea required rows={3} className={field} />
        </label>
        <div className="mt-5 flex justify-end gap-3">
          <OutlineButton onClick={onClose}>Not now</OutlineButton>
          <RaisedButton type="submit" iconEnd={<PaperPlaneRightIcon size={16} weight="bold" aria-hidden />}>
            Send request
          </RaisedButton>
        </div>
      </form>
    </Dialog>
  )
}

/** What FR-18 asks a receipt to show: amount, date, service, practitioner and reference. */
export function ReceiptDialog({ session, onClose }: Props) {
  const rows = [
    ['Amount', naira(session.feeKobo / 100)],
    ['Date', `${longDay(dayKey(session.startsAt))}, ${time(session.startsAt)} ${TIME_ZONE_LABEL}`],
    ['Service', session.serviceName],
    ['Practitioner', session.practitionerName],
    ['Reference', `WL-${session.id.toUpperCase()}`],
  ]

  return (
    <Dialog title="Receipt" onClose={onClose}>
      <div className="px-6 pb-6">
        <dl className="mt-3 divide-y divide-border border-y border-border text-[15px]">
          {rows.map(([term, value]) => (
            <div key={term} className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted-foreground">{term}</dt>
              <dd className="text-right">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex justify-end">
          <RaisedButton
            onClick={() => downloadText(`wellora-receipt-${session.id}.txt`, ['Wellora receipt', '', ...rows.map(([term, value]) => `${term}: ${value}`)])}
            iconEnd={<DownloadSimpleIcon size={16} weight="bold" aria-hidden />}
          >
            Download
          </RaisedButton>
        </div>
      </div>
    </Dialog>
  )
}
