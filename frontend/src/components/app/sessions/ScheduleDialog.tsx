import { useState, type FormEvent, type ReactNode } from 'react'
import { CaretLeftIcon, CaretRightIcon, GlobeHemisphereEastIcon } from '@phosphor-icons/react'
import { Checkbox } from '../../auth/fields'
import Dialog from '../Dialog'
import OutlineButton from '../../OutlineButton'
import RaisedButton from '../../RaisedButton'
import { longDay, monthTitle, TIME_ZONE_LABEL } from '@/lib/dates'
import { naira } from '@/lib/format'
import {
  AVAILABLE_TIMES,
  CHARGE_DAYS_BEFORE,
  FREQUENCY,
  FREQUENCY_LABELS,
  nextCharge,
  SCHEDULE_STATUS,
  updateSchedule,
  WEEKDAY_NAMES,
  type Frequency,
  type Schedule,
  type Slot,
} from '@/lib/scheduleStore'

// Copy: docs/design/copy/client/08-recurring.md

// The day tiles and time pills follow the booking scene on the home page (how-it-works/BookScene).
const picked = 'bg-brand text-brand-foreground ring-brand'
const unpicked = 'bg-foreground/[0.04] text-foreground ring-foreground/10 enabled:hover:ring-foreground/30'
const arrow = 'grid size-8 shrink-0 place-items-center rounded-full border border-border enabled:hover:border-foreground/50 disabled:opacity-35'

type PillProps = { on: boolean; disabled?: boolean; onClick: () => void; children: ReactNode; className?: string }

function Pill({ on, disabled, onClick, children, className = 'rounded-btn py-2 text-small' }: PillProps) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={`text-center font-medium ring-1 transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-35 ${className} ${on ? picked : unpicked}`}
    >
      {children}
    </button>
  )
}

/** The practitioner's free times that day, plus the one already held. */
const timesFor = (weekday: number, held?: string) =>
  [...new Set([...(AVAILABLE_TIMES[weekday] ?? []), ...(held ? [held] : [])])].sort((a, b) => minutesOfDay(a) - minutesOfDay(b))

/** "2:00 pm" as minutes since midnight, to keep the pills in order. */
const minutesOfDay = (label: string) => {
  const [hour, minute] = label.split(/[: ]/).map(Number)
  return ((hour % 12) + (label.endsWith('pm') ? 12 : 0)) * 60 + minute
}

/**
 * Pick one or more days, then a time for each: the time pills show one day at a time and move to the
 * next day that still needs one, with arrows to go back and forth. Starting needs its own unticked
 * consent; changing shows the new amount first.
 */
export default function ScheduleDialog({ schedule, starting, onClose }: { schedule: Schedule; starting: boolean; onClose: () => void }) {
  // Weekday to time; a chosen day without a time yet holds an empty string.
  const [times, setTimes] = useState<Record<number, string>>(() => Object.fromEntries(schedule.slots.map(s => [s.weekday, s.time])))
  const [current, setCurrent] = useState(schedule.slots[0]?.weekday ?? 0)
  const [frequency, setFrequency] = useState<Frequency>(schedule.frequency)

  const days = Object.keys(times).map(Number).sort((a, b) => a - b)
  const day = days.includes(current) ? current : days[0]
  const at = days.indexOf(day)
  const slots: Slot[] = days.filter(d => times[d]).map(d => ({ weekday: d, time: times[d] }))
  const missing = days.find(d => !times[d])
  const ready = days.length > 0 && missing === undefined
  const charge = nextCharge({ slots, frequency, feeKobo: schedule.feeKobo })
  const firstName = schedule.practitionerName.split(' ')[0]

  const toggle = (weekday: number) => {
    const next = { ...times }
    if (weekday in next) delete next[weekday]
    else next[weekday] = ''
    setTimes(next)
    // Show the earliest day still waiting for a time, so picking starts with the first one.
    const chosen = Object.keys(next).map(Number).sort((a, b) => a - b)
    setCurrent(chosen.find(d => !next[d]) ?? chosen[0] ?? 0)
  }

  const pickTime = (time: string) => {
    const next = { ...times, [day]: time }
    setTimes(next)
    const waiting = [...days.slice(at + 1), ...days.slice(0, at)].find(d => !next[d])
    if (waiting !== undefined) setCurrent(waiting)
  }

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!ready) return
    updateSchedule({ slots, frequency, status: SCHEDULE_STATUS.active })
    onClose()
  }

  return (
    <Dialog title={starting ? `Keep seeing ${firstName} regularly` : 'Change days or times'} onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-4 px-6 pb-6 pt-3">
        <fieldset>
          <legend className="mb-2 text-small font-medium">Days (pick one or more)</legend>
          <div className="grid grid-cols-7 gap-1">
            {WEEKDAY_NAMES.map((name, i) => (
              <Pill key={name} on={i in times} disabled={!AVAILABLE_TIMES[i] && !(i in times)} onClick={() => toggle(i)} className="rounded-input py-2.5 text-caption">
                <span aria-hidden>{name.slice(0, 3)}</span>
                <span className="sr-only">{name}</span>
              </Pill>
            ))}
          </div>
        </fieldset>

        {days.length > 0 ? (
          <div role="group" aria-label={`Time on ${WEEKDAY_NAMES[day]}`}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <button type="button" className={arrow} disabled={at === 0} onClick={() => setCurrent(days[at - 1])} aria-label="Previous day">
                <CaretLeftIcon size={14} aria-hidden />
              </button>
              <p aria-live="polite" className="text-small font-medium">
                Time on {WEEKDAY_NAMES[day]}
                <span className="font-normal text-muted-foreground">
                  {' '}
                  · {at + 1} of {days.length}
                </span>
              </p>
              <button type="button" className={arrow} disabled={at === days.length - 1} onClick={() => setCurrent(days[at + 1])} aria-label="Next day">
                <CaretRightIcon size={14} aria-hidden />
              </button>
            </div>
            {/* Keyed by day, so the pills swap in when the day changes */}
            <div key={day} className="step-swap grid grid-cols-3 gap-1.5">
              {timesFor(day, schedule.slots.find(s => s.weekday === day)?.time).map(time => (
                <Pill key={time} on={times[day] === time} onClick={() => pickTime(time)}>
                  {time}
                </Pill>
              ))}
            </div>
            <p className="mt-2 flex items-center gap-1 text-caption text-muted-foreground">
              <GlobeHemisphereEastIcon size={14} aria-hidden />
              Times in your timezone ({TIME_ZONE_LABEL}, Lagos)
            </p>
          </div>
        ) : (
          <p className="text-small text-muted-foreground">Pick a day to see {firstName}'s free times.</p>
        )}

        <fieldset>
          <legend className="mb-2 text-small font-medium">How often</legend>
          <div className="grid grid-cols-2 gap-1.5">
            {Object.values(FREQUENCY).map(f => (
              <Pill key={f} on={frequency === f} onClick={() => setFrequency(f)}>
                {FREQUENCY_LABELS[f]}
              </Pill>
            ))}
          </div>
        </fieldset>

        <p aria-live="polite" className="rounded-input bg-brand-tint p-3 text-[15px]">
          {ready ? (
            <>
              {charge.count} sessions in {monthTitle(charge.month)}, from {longDay(charge.first)}. {naira(charge.amountKobo / 100)} a month.
              {!starting && <span className="block text-small text-muted-foreground">Changes start from your next month.</span>}
            </>
          ) : missing !== undefined ? (
            `Pick a time for ${WEEKDAY_NAMES[missing]}.`
          ) : (
            'Pick at least one day.'
          )}
        </p>
        {starting && ready && (
          <Checkbox required>
            I agree to be charged {naira(charge.amountKobo / 100)} each month to my {schedule.cardBrand} card ending {schedule.cardLast4}, {CHARGE_DAYS_BEFORE} days before the first session of
            each month. I can pause, change or cancel any time.
          </Checkbox>
        )}
        <div className="flex justify-end gap-3">
          <OutlineButton onClick={onClose}>Not now</OutlineButton>
          <RaisedButton type="submit" disabled={!ready} className="disabled:opacity-50">
            {starting ? 'Start regular sessions' : 'Save changes'}
          </RaisedButton>
        </div>
      </form>
    </Dialog>
  )
}
