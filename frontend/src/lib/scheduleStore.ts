import { createStore } from './createStore'
import { addDays, addMonths, dayKey, monthDays, sameMonth, time } from './dates'
import { REGULAR_ID, sampleSessions } from '@/data/sampleDashboard'

/* The client's regular (recurring) sessions: PRD FR-19 to FR-22, FR-70. Wire the API in here. */

export const FREQUENCY = { weekly: 'weekly', fortnightly: 'fortnightly' } as const
export type Frequency = (typeof FREQUENCY)[keyof typeof FREQUENCY]
export const FREQUENCY_LABELS: Record<Frequency, string> = { weekly: 'Every week', fortnightly: 'Every two weeks' }

export const SCHEDULE_STATUS = { active: 'active', paused: 'paused', cancelled: 'cancelled' } as const

export const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
/*
 * When the practitioner is free, by weekday (0 is Monday; no entry means they don't work that day).
 * Sample data: the real list comes from their availability.
 */
export const AVAILABLE_TIMES: Partial<Record<number, string[]>> = {
  0: ['9:00 am', '11:00 am', '2:00 pm', '4:00 pm'],
  1: ['9:00 am', '11:00 am', '12:00 pm', '2:00 pm', '6:00 pm'],
  2: ['11:00 am', '2:00 pm', '4:00 pm'],
  3: ['9:00 am', '4:00 pm', '6:00 pm'],
  4: ['9:00 am', '11:00 am', '2:00 pm'],
  5: ['11:00 am', '12:00 pm'],
}

/** One chosen day and its time. */
export type Slot = { weekday: number; time: string }

/** Days before a month's first session that it is charged (FR-20). */
export const CHARGE_DAYS_BEFORE = 3

export type Schedule = {
  id: string
  practitionerName: string
  photo: string
  feeKobo: number
  /** One or more days a week (FR-19), in week order. */
  slots: Slot[]
  frequency: Frequency
  status: (typeof SCHEDULE_STATUS)[keyof typeof SCHEDULE_STATUS]
  cardBrand: string
  cardLast4: string
}

const weekdayOf = (key: string) => (new Date(`${key}T12:00:00Z`).getUTCDay() + 6) % 7

function initial(): Schedule {
  const first = sampleSessions.find(s => s.scheduleId === REGULAR_ID)!
  return {
    id: REGULAR_ID,
    practitionerName: first.practitionerName,
    photo: first.photo,
    feeKobo: first.feeKobo,
    slots: [{ weekday: weekdayOf(dayKey(first.startsAt)), time: time(first.startsAt) }],
    frequency: FREQUENCY.weekly,
    status: SCHEDULE_STATUS.active,
    cardBrand: 'Visa',
    cardLast4: '4081',
  }
}

const store = createStore<Schedule>('wellora-schedule-v2', initial)

export const useSchedule = store.use
export const updateSchedule = (patch: Partial<Schedule>) => store.set({ ...store.get(), ...patch })


/** Next month's sessions on every chosen day, and when they are charged: the soonest amount a change would affect. */
export function nextCharge({ slots, frequency, feeKobo }: Pick<Schedule, 'slots' | 'frequency' | 'feeKobo'>, today = dayKey(new Date())) {
  const month = addMonths(today, 1)
  const inMonth = monthDays(month).filter(day => sameMonth(day, month))
  const dates = slots
    .flatMap(({ weekday }) => {
      const days = inMonth.filter(day => weekdayOf(day) === weekday)
      return frequency === FREQUENCY.weekly ? days : days.filter((_, i) => i % 2 === 0)
    })
    .sort()
  const first = dates[0] ?? month
  return { month, first, count: dates.length, amountKobo: dates.length * feeKobo, chargeOn: addDays(first, -CHARGE_DAYS_BEFORE) }
}
