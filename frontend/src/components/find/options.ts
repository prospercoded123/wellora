import { LANGUAGE_OPTIONS, SESSION_TIMES, SUPPORT_TYPES, TOPICS } from '@/data/preferences'
import { AVAILABILITY_LABELS, MIN_STARS, SORT_LABELS, type Availability, type Sort } from '@/lib/directory'
import { directory } from '@/data/directory'

/* The choices behind each filter. "Not sure yet" answers aren't filters, so they're left out. */

const real = <T extends { exclusive?: boolean }>(options: T[]) => options.filter(o => !o.exclusive)

export const SERVICE_CHOICES = real(SUPPORT_TYPES).map(o => ({ id: o.id, label: o.short ?? o.label }))
export const SPECIALTY_CHOICES = real(TOPICS).filter(o => o.id !== 'something-else')
export const LANGUAGE_CHOICES = LANGUAGE_OPTIONS
export const TIME_CHOICES = SESSION_TIMES
export const PROFESSION_CHOICES = [...new Set(directory.map(p => p.profession))].map(p => ({ id: p, label: p }))
export const AVAILABILITY_CHOICES = Object.entries(AVAILABILITY_LABELS).map(([id, label]) => ({ id: id as Availability, label }))
export const RATING_CHOICES = MIN_STARS.map(stars => ({ id: stars, label: stars ? `${stars} stars and up` : 'Any rating' }))
export const SORT_CHOICES = Object.entries(SORT_LABELS).map(([id, label]) => ({ id: id as Sort, label }))

export const labelsOf = (choices: { id: string; label: string }[], ids: string[]) => choices.filter(c => ids.includes(c.id)).map(c => c.label)
