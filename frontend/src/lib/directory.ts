import { addDays, dayKey } from './dates'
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

/** Fee bands in naira; `max` of null means no upper limit. */
export const FEE_BANDS = [
  { id: 'any', label: 'Any fee', min: 0, max: null },
  { id: 'under-12', label: 'Up to ₦12,000', min: 0, max: 12000 },
  { id: '12-16', label: '₦12,000 - ₦16,000', min: 12000, max: 16000 },
  { id: 'over-16', label: '₦16,000 and up', min: 16000, max: null },
]

export const MIN_STARS = [0, 3, 4, 4.5]

export type Filters = {
  query: string
  services: string[]
  professions: string[]
  specialties: string[]
  languages: string[]
  times: string[]
  availability: Availability
  feeBand: string
  minRating: number
  sort: Sort
}

export const NO_FILTERS: Filters = {
  query: '',
  services: [],
  professions: [],
  specialties: [],
  languages: [],
  times: [],
  availability: AVAILABILITY.any,
  feeBand: FEE_BANDS[0].id,
  minRating: 0,
  sort: SORTS.match,
}

export const lowestFee = (p: Practitioner) => Math.min(...p.services.map(s => s.feeKobo))
export const hasRating = (p: Practitioner) => p.rating !== undefined && p.ratingCount >= MIN_RATINGS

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
  const band = FEE_BANDS.find(b => b.id === f.feeBand) ?? FEE_BANDS[0]
  const until = f.availability === AVAILABILITY.any ? null : addDays(dayKey(now), AVAILABILITY_DAYS[f.availability])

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
        anyOf(f.times, p.times) &&
        (!until || dayKey(p.nextAvailableAt) <= until) &&
        fee >= band.min &&
        (band.max === null || fee <= band.max) &&
        (!f.minRating || (hasRating(p) && p.rating! >= f.minRating))
      )
    })
    .sort(ORDER[f.sort])
}
