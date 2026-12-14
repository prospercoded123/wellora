/*
 * Calendar days and times in the client's timezone. A "day key" is YYYY-MM-DD in that zone;
 * day arithmetic runs in UTC on the key, so daylight saving and local clocks can't shift a day.
 */

export const TIME_ZONE = 'Africa/Lagos'
export const TIME_ZONE_LABEL = 'WAT'

const format = (options: Intl.DateTimeFormatOptions, date: Date, timeZone = TIME_ZONE) =>
  new Intl.DateTimeFormat('en-GB', { timeZone, ...options }).format(date)

export const dayKey = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(date)

const fromKey = (key: string) => new Date(`${key}T12:00:00Z`)

export const addDays = (key: string, days: number) => {
  const date = fromKey(key)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export const addMonths = (key: string, months: number) => {
  const date = fromKey(`${key.slice(0, 7)}-01`)
  date.setUTCMonth(date.getUTCMonth() + months)
  return date.toISOString().slice(0, 10)
}

export const sameMonth = (a: string, b: string) => a.slice(0, 7) === b.slice(0, 7)

/** Monday of the week the day is in. */
export const weekStart = (key: string) => addDays(key, -((fromKey(key).getUTCDay() + 6) % 7))

export const weekDays = (key: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(key), i))

/** Whole weeks covering the month, Monday first. */
export function monthDays(key: string) {
  const first = `${key.slice(0, 7)}-01`
  const last = addDays(addMonths(first, 1), -1)
  const days: string[] = []
  for (let day = weekStart(first); day <= last || days.length % 7 !== 0; day = addDays(day, 1)) days.push(day)
  return days
}

export const dayNumber = (key: string) => Number(key.slice(8))
export const monthTitle = (key: string) => format({ month: 'long', year: 'numeric' }, fromKey(key), 'UTC')
export const longDay = (key: string) => format({ weekday: 'long', day: 'numeric', month: 'long' }, fromKey(key), 'UTC')
export const shortDay = (date: Date) => format({ weekday: 'short', day: 'numeric', month: 'short' }, date)
export const time = (date: Date) => format({ hour: 'numeric', minute: '2-digit', hour12: true }, date)

export const minutesBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / 60_000)

/** "Today", "Tomorrow" or the weekday and date. */
export function relativeDay(date: Date, now = new Date()) {
  const key = dayKey(date)
  if (key === dayKey(now)) return 'Today'
  if (key === addDays(dayKey(now), 1)) return 'Tomorrow'
  return shortDay(date)
}

export function greeting(now = new Date()) {
  const hour = Number(format({ hour: 'numeric', hourCycle: 'h23' }, now))
  if (hour < 12) return 'Good morning'
  return hour < 17 ? 'Good afternoon' : 'Good evening'
}
