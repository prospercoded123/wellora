import { useCallback, useState, type MouseEvent } from 'react'
import { ArrowsInSimpleIcon, ArrowsOutSimpleIcon, CalendarDotsIcon, CaretLeftIcon, CaretRightIcon, XCircleIcon } from '@phosphor-icons/react'
import Popover from '../Popover'
import SessionActions, { type SessionHandlers } from './SessionActions'
import SessionSummary from './SessionSummary'
import { TONES, toneOf } from './status'
import { cancelRule, rescheduleRule, type Session } from '@/lib/booking'
import { addDays, addMonths, dayKey, dayNumber, longDay, monthDays, monthTitle, sameMonth, time, weekDays } from '@/lib/dates'
import { LARGE_SCREEN, useMediaQuery } from '@/lib/useMediaQuery'

/*
 * The client's sessions by day. A ring round a day's number shows its state. Click (or tap) a day for
 * the details; right-click it for Reschedule and Cancel. Month view on desktop; phones start on the
 * current week and can open the month.
 */

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const POPOVERS = { details: 'details', menu: 'menu' } as const
type Open = { kind: (typeof POPOVERS)[keyof typeof POPOVERS]; day: string; anchor: DOMRect }

const arrow = 'grid size-9 place-items-center rounded-btn border border-border hover:border-foreground/40'

export default function SessionCalendar({ sessions, onReschedule, onCancel }: SessionHandlers & { sessions: Session[] }) {
  const desktop = useMediaQuery(LARGE_SCREEN)
  const today = dayKey(new Date())
  const [cursor, setCursor] = useState(today)
  const [expanded, setExpanded] = useState(false)
  const [open, setOpen] = useState<Open | null>(null)
  const close = useCallback(() => setOpen(null), [])

  const month = desktop || expanded
  const days = month ? monthDays(cursor) : weekDays(cursor)
  const step = (by: number) => setCursor(month ? addMonths(cursor, by) : addDays(cursor, by * 7))
  const on = (day: string) => sessions.filter(s => dayKey(s.startsAt) === day).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())

  const show = (kind: Open['kind'], day: string) => (e: MouseEvent<HTMLButtonElement>) => {
    if (!on(day).length) return
    e.preventDefault()
    // A right-click menu opens at the pointer; details, and the menu key, open at the day.
    const atPointer = kind === POPOVERS.menu && (e.clientX || e.clientY)
    const anchor = atPointer ? new DOMRect(e.clientX, e.clientY, 0, 0) : e.currentTarget.getBoundingClientRect()
    setOpen({ kind, day, anchor })
  }

  /** Closes the popover, then hands the session to a dialog. */
  const then = (action: (session: Session) => void) => (session: Session) => {
    close()
    action(session)
  }

  return (
    <section aria-labelledby="calendar-title" className="rounded-card bg-card p-4 ring-1 ring-foreground/10 md:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h2 id="calendar-title" className="text-h3 font-normal">
            Sessions for {monthTitle(cursor)}
          </h2>
          <p className="mt-0.5 hidden text-small text-muted-foreground lg:block">Click a day for details. Right-click to reschedule or cancel.</p>
          <p className="mt-0.5 text-small text-muted-foreground lg:hidden">Tap a day for details.</p>
        </div>
        <div className="flex items-center gap-2">
          {cursor !== today && (
            <button type="button" onClick={() => setCursor(today)} className="h-9 rounded-btn px-3 text-small font-medium text-link hover:underline">
              Today
            </button>
          )}
          <button type="button" onClick={() => step(-1)} aria-label={month ? 'Previous month' : 'Previous week'} className={arrow}>
            <CaretLeftIcon size={16} aria-hidden />
          </button>
          <button type="button" onClick={() => step(1)} aria-label={month ? 'Next month' : 'Next week'} className={arrow}>
            <CaretRightIcon size={16} aria-hidden />
          </button>
          <button type="button" onClick={() => setExpanded(!expanded)} aria-label={expanded ? 'Show one week' : 'Show the whole month'} className={`${arrow} lg:hidden`}>
            {expanded ? <ArrowsInSimpleIcon size={16} aria-hidden /> : <ArrowsOutSimpleIcon size={16} aria-hidden />}
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS.map(day => (
          <span key={day} className="pb-1 text-caption font-medium text-subtle">
            {day}
          </span>
        ))}
        {days.map(day => {
          const list = on(day)
          const outside = month && !sameMonth(day, cursor)
          // The ring takes the state of the most pressing session that day.
          const tone = list.length ? Object.values(TONES).find(t => list.some(s => toneOf(s.status).key === t.key)) : undefined
          return (
            <div key={day} className="flex justify-center">
              <button
                type="button"
                onClick={show(POPOVERS.details, day)}
                onContextMenu={show(POPOVERS.menu, day)}
                aria-haspopup={list.length ? 'dialog' : undefined}
                aria-disabled={!list.length}
                aria-current={day === today ? 'date' : undefined}
                aria-label={[longDay(day), ...list.map(s => `${toneOf(s.status).label} session with ${s.practitionerName} at ${time(s.startsAt)}`)].join(', ')}
                className={`relative grid size-10 place-items-center rounded-full border-2 text-[15px] transition-colors md:size-12 ${
                  tone ? `${tone.ring} cursor-pointer font-medium hover:bg-foreground/[0.08]` : 'cursor-default border-transparent'
                } ${day === today ? 'bg-foreground/[0.1]' : ''} ${outside ? 'text-subtle opacity-50' : 'text-foreground'}`}
              >
                {dayNumber(day)}
                {list.length > 1 && (
                  <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-brand text-[10px] text-brand-foreground">{list.length}</span>
                )}
              </button>
            </div>
          )
        })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-border pt-4 text-caption text-muted-foreground">
        {Object.values(TONES).map(t => (
          <li key={t.key} className="flex items-center gap-1.5">
            <span aria-hidden className={`size-3 rounded-full border-2 ${t.ring}`} />
            {t.label}
          </li>
        ))}
      </ul>

      {open?.kind === POPOVERS.details && (
        <Popover anchor={open.anchor} onClose={close} label={`Sessions on ${longDay(open.day)}`}>
          <p className="border-b border-border px-4 py-3 text-small font-medium">{longDay(open.day)}</p>
          {on(open.day).map(session => (
            <div key={session.id} className="border-b border-border p-4 last:border-b-0">
              <SessionSummary session={session} />
              <SessionActions session={session} onReschedule={then(onReschedule)} onCancel={then(onCancel)} className="mt-4" />
            </div>
          ))}
        </Popover>
      )}

      {open?.kind === POPOVERS.menu && (
        <Popover anchor={open.anchor} onClose={close} label={`Actions for ${longDay(open.day)}`} width={240}>
          {on(open.day).map(session => (
            <div key={session.id} className="border-b border-border p-1.5 last:border-b-0">
              <p className="px-3 pb-1 pt-2 text-caption text-muted-foreground">
                {time(session.startsAt)}, {session.practitionerName}
              </p>
              {[
                { label: 'Reschedule', icon: CalendarDotsIcon, rule: rescheduleRule(session), run: then(onReschedule) },
                { label: 'Cancel', icon: XCircleIcon, rule: cancelRule(session), run: then(onCancel) },
              ].map(({ label, icon: ItemIcon, rule, run }) => (
                <button
                  key={label}
                  type="button"
                  disabled={!rule.allowed}
                  onClick={() => run(session)}
                  className="flex w-full items-start gap-3 rounded-input px-3 py-2 text-left text-[15px] enabled:hover:bg-foreground/[0.07] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ItemIcon size={18} className="mt-0.5 shrink-0" aria-hidden />
                  <span>
                    {label}
                    {rule.reason && <span className="block text-caption text-muted-foreground">{rule.reason}</span>}
                  </span>
                </button>
              ))}
            </div>
          ))}
        </Popover>
      )}
    </section>
  )
}
