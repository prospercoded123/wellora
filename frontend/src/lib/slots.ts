import { addDays, dayKey } from './dates'
import type { Practitioner } from './directory'

/* Open times for the next two weeks. Made from the practitioner's usual times until the API sends real slots. */

export const SLOT_DAYS = 14
/** A slot is held this long while the client pays (FR-12). */
export const HOLD_MINUTES = 10

// Lagos is UTC+1 all year.
const at = (day: string, hour: number) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00+01:00`)
const isWeekend = (day: string) => [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())

const HOURS = { 'weekday-mornings': [9, 11], 'weekday-evenings': [16, 18], weekends: [11, 12] } as Record<string, number[]>

export function openSlots(person: Practitioner, now = new Date()) {
  const first = dayKey(person.nextAvailableAt)
  return Array.from({ length: SLOT_DAYS }, (_, i) => addDays(dayKey(now), i + 1)).map(day => ({
    day,
    times:
      day < first
        ? []
        : person.times.filter(t => (t === 'weekends') === isWeekend(day)).flatMap(t => HOURS[t] ?? []).sort((a, b) => a - b).map(hour => at(day, hour)),
  }))
}
