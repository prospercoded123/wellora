import { CalendarDotsIcon, VideoCameraIcon, XCircleIcon, type Icon } from '@phosphor-icons/react'
import { canJoin, cancelRule, isUpcoming, rescheduleRule, type Rule, type Session } from '@/lib/booking'
import { ROUTES } from '@/lib/routes'

export type SessionHandlers = { onReschedule: (session: Session) => void; onCancel: (session: Session) => void }

const base = 'inline-flex h-9 items-center justify-center gap-1.5 rounded-btn px-3.5 text-small font-medium disabled:cursor-not-allowed disabled:opacity-45'
const outline = `${base} border border-border enabled:hover:border-foreground/50`
const join = `${base} raised text-brand-foreground`

/** A disabled action stays visible, with the reason as its tooltip and for screen readers. */
function Action({ rule, label, icon: ActionIcon, onClick }: { rule: Rule; label: string; icon: Icon; onClick: () => void }) {
  return (
    <button type="button" disabled={!rule.allowed} title={rule.reason} aria-description={rule.reason} onClick={onClick} className={outline}>
      <ActionIcon size={16} aria-hidden />
      {label}
    </button>
  )
}

/** Join (when the session is still to come), Reschedule and Cancel. */
export default function SessionActions({ session, onReschedule, onCancel, className = '' }: SessionHandlers & { session: Session; className?: string }) {
  const reschedule = rescheduleRule(session)
  const cancel = cancelRule(session)
  const upcoming = isUpcoming(session)
  const joinable = canJoin(session)
  const joinLabel = (
    <>
      <VideoCameraIcon size={16} aria-hidden />
      Join
    </>
  )
  return (
    <div className={className}>
      <div className="flex flex-wrap gap-2">
        {upcoming &&
          (joinable ? (
            <a href={`${ROUTES.sessions}/${session.id}/call`} className={join}>
              {joinLabel}
            </a>
          ) : (
            <button type="button" disabled className={join}>
              {joinLabel}
            </button>
          ))}
        <Action rule={reschedule} label="Reschedule" icon={CalendarDotsIcon} onClick={() => onReschedule(session)} />
        <Action rule={cancel} label="Cancel" icon={XCircleIcon} onClick={() => onCancel(session)} />
      </div>
    </div>
  )
}
