import { addDays, dayKey, TIME_ZONE } from './dates'
import { openSlots } from './slots'
import type { SupportType } from '@/data/preferences'

/*
 * Practitioner search: the shape, filters and ordering (PRD FR-9, FR-11, FR-59, FR-78).
 * Fields follow the backend search result (dto/practitioner-filter.dto.ts) plus what the card shows
 * and the API doesn't return yet: photo and rating. Move filtering to the API when it is wired.
 */

export type ServiceOffer = { type: SupportType; feeKobo: number; durationMinutes: number }

export type Practitioner = {
  id: string
  name: string
  profession: string
  bio: string
  photo: string
  languages: string[]
  specialties: string[]
  services: ServiceOffer[]
  /** Days of the week they take sessions, as SESSION_TIMES ids. */
  times: string[]
  nextAvailableAt: Date
  rating?: number
  ratingCount: number
}

/** A score shows only once there are this many ratings (FR-59). */
export const MIN_RATINGS = 3

export const AVAILABILITY = { any: 'any', today: 'today', week: 'week', fortnight: 'fortnight' } as const
export type Availability = (typeof AVAILABILITY)[keyof typeof AVAILABILITY]
export const AVAILABILITY_LABELS: Record<Availability, string> = { any: 'Any time', today: 'Today', week: 'This week', fortnight: 'Next 2 weeks' }
const AVAILABILITY_DAYS: Record<Availability, number> = { any: Infinity, today: 0, week: 7, fortnight: 14 }

export const SORTS = { match: 'match', rating: 'rating', soonest: 'soonest', fee: 'fee' } as const
export type Sort = (typeof SORTS)[keyof typeof SORTS]
export const SORT_LABELS: Record<Sort, string> = { match: 'Best match', rating: 'Top rated', soonest: 'Soonest', fee: 'Lowest fee' }

/** The ends of the two sliders. At an end, that side is open. */
export const FEE_RANGE: [number, number] = [5000, 30000]
export const FEE_STEP = 500
export const HOUR_RANGE: [number, number] = [8, 20]

/** Ready-made fee ranges for the quick filter; the slider in All filters can set any range. */
export const FEE_BANDS: { id: string; label: string; range: [number, number] }[] = [
  { id: 'any', label: 'Any fee', range: FEE_RANGE },
  { id: 'under-12', label: 'Up to ₦12,000', range: [FEE_RANGE[0], 12000] },
  { id: '12-16', label: '₦12,000 - ₦16,000', range: [12000, 16000] },
  { id: 'over-16', label: '₦16,000 and up', range: [16000, FEE_RANGE[1]] },
]

/** 0 is Monday. */
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6]

export type Filters = {
  query: string
  services: string[]
  professions: string[]
  specialties: string[]
  languages: string[]
  /** Weekdays the reader can make, 0 being Monday; none picked means any. */
  days: number[]
  /** Earliest and latest start, as hours of the day. */
  hours: [number, number]
  availability: Availability
  /** Lowest and highest fee in naira. */
  fee: [number, number]
  minRating: number
  sort: Sort
}

export const NO_FILTERS: Filters = {
  query: '',
  services: [],
  professions: [],
  specialties: [],
  languages: [],
  days: [],
  hours: HOUR_RANGE,
  availability: AVAILABILITY.any,
  fee: FEE_RANGE,
  minRating: 0,
  sort: SORTS.match,
}

export const lowestFee = (p: Practitioner) => Math.min(...p.services.map(s => s.feeKobo))
export const hasRating = (p: Practitioner) => p.rating !== undefined && p.ratingCount >= MIN_RATINGS

const weekdayOf = (date: Date) => (new Date(`${dayKey(date)}T12:00:00Z`).getUTCDay() + 6) % 7
const hourOf = (date: Date) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: 'numeric', hourCycle: 'h23' }).format(date))

/** Whether they are free when the reader wants: any open slot on a picked day, hour and date. */
function freeWhenWanted(p: Practitioner, f: Filters, now: Date) {
  const until = f.availability === AVAILABILITY.any ? null : addDays(dayKey(now), AVAILABILITY_DAYS[f.availability])
  const narrowed = f.days.length > 0 || f.hours[0] > HOUR_RANGE[0] || f.hours[1] < HOUR_RANGE[1]
  const free = narrowed ? openSlots(p, now).flatMap(d => d.times).filter(t => (!f.days.length || f.days.includes(weekdayOf(t))) && hourOf(t) >= f.hours[0] && hourOf(t) <= f.hours[1]) : [p.nextAvailableAt]
  return free.some(t => !until || dayKey(t) <= until)
}

/** Nothing picked in a list means everything passes. */
const anyOf = (picked: string[], has: string[]) => !picked.length || picked.some(p => has.includes(p))

// Ratings weighted so a few high scores don't outrank many good ones (FR-60).
const AVERAGE = 4.2
const WEIGHT = 5
const weighted = (p: Practitioner) => ((p.rating ?? AVERAGE) * p.ratingCount + AVERAGE * WEIGHT) / (p.ratingCount + WEIGHT)

const ORDER: Record<Sort, (a: Practitioner, b: Practitioner) => number> = {
  match: (a, b) => weighted(b) - weighted(a) || a.nextAvailableAt.getTime() - b.nextAvailableAt.getTime(),
  rating: (a, b) => weighted(b) - weighted(a),
  soonest: (a, b) => a.nextAvailableAt.getTime() - b.nextAvailableAt.getTime(),
  fee: (a, b) => lowestFee(a) - lowestFee(b),
}

/**
 * The practitioners that pass the filters, in order. `words` turns a practitioner's ids into the
 * words a reader would type, for the search box.
 */
export function searchPractitioners(list: Practitioner[], f: Filters, words: (p: Practitioner) => string, now = new Date()) {
  const terms = f.query.toLowerCase().split(/\s+/).filter(Boolean)

  return list
    .filter(p => {
      const text = words(p).toLowerCase()
      const fee = lowestFee(p) / 100
      return (
        terms.every(t => text.includes(t)) &&
        anyOf(f.services, p.services.map(s => s.type)) &&
        anyOf(f.professions, [p.profession]) &&
        anyOf(f.specialties, p.specialties) &&
        anyOf(f.languages, p.languages) &&
        freeWhenWanted(p, f, now) &&
        (f.fee[0] <= FEE_RANGE[0] || fee >= f.fee[0]) &&
        (f.fee[1] >= FEE_RANGE[1] || fee <= f.fee[1]) &&
        (!f.minRating || (hasRating(p) && p.rating! >= f.minRating))
      )
    })
    .sort(ORDER[f.sort])
}
