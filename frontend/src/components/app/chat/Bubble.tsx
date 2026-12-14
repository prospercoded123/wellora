import { ArrowClockwiseIcon, CheckIcon, ChecksIcon, ClockIcon, FlagIcon } from '@phosphor-icons/react'
import VoiceNote from './VoiceNote'
import { DELIVERY, MESSAGE_KIND, SENDER, type Delivery, type Message } from '@/lib/chat'
import { time } from '@/lib/dates'

const ticks: Record<Delivery, { icon: typeof CheckIcon; label: string }> = {
  [DELIVERY.sending]: { icon: ClockIcon, label: 'Sending' },
  [DELIVERY.sent]: { icon: CheckIcon, label: 'Sent' },
  [DELIVERY.read]: { icon: ChecksIcon, label: 'Read' },
  [DELIVERY.failed]: { icon: ArrowClockwiseIcon, label: "Couldn't send" },
}

type BubbleProps = { message: Message; photo: string; onRetry: () => void; onReport: () => void }

/** One message: theirs on the left with their photo, yours on the right with its delivery state. */
export default function Bubble({ message, photo, onRetry, onReport }: BubbleProps) {
  const mine = message.from === SENDER.me
  const tick = message.delivery && ticks[message.delivery]
  const failed = message.delivery === DELIVERY.failed

  return (
    <li className={`group flex items-end gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
      {!mine && <img src={photo} alt="" className="mb-5 size-7 shrink-0 rounded-full object-cover object-top" />}
      <div className={`flex max-w-[85%] flex-col ${mine ? 'items-end' : 'items-start'}`}>
        <div
          className={`pop-in whitespace-pre-wrap break-words rounded-tile px-3.5 py-2 text-[15px] leading-snug ${
            mine ? 'rounded-br-[6px] bg-brand text-brand-foreground' : 'rounded-bl-[6px] bg-foreground/[0.08]'
          }`}
        >
          {message.kind === MESSAGE_KIND.voice ? <VoiceNote url={message.audioUrl} seconds={message.audioSeconds} /> : message.body}
        </div>
        <span className="mt-0.5 flex items-center gap-1 text-caption text-subtle">
          {time(new Date(message.sentAt))}
          {tick && !failed && <tick.icon size={14} role="img" aria-label={tick.label} />}
          {failed && (
            <button type="button" onClick={onRetry} className="flex items-center gap-1 font-medium text-danger">
              <ArrowClockwiseIcon size={14} aria-hidden />
              Couldn't send. Tap to try again.
            </button>
          )}
        </span>
      </div>
      {!mine && (
        <button
          type="button"
          onClick={onReport}
          aria-label="Report this message"
          title="Report this message"
          className="mb-5 grid size-7 shrink-0 place-items-center rounded-full text-subtle hover:bg-foreground/[0.07] hover:text-foreground focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
        >
          <FlagIcon size={14} aria-hidden />
        </button>
      )}
    </li>
  )
}
