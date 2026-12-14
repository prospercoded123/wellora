import { LANGUAGE_OPTIONS, SUPPORT_TYPES, TOPICS } from '@/data/preferences'
import { AVAILABILITY_LABELS, FEE_RANGE, SORT_LABELS, type Availability, type Sort } from '@/lib/directory'
import { directory } from '@/data/directory'
import { naira } from '@/lib/format'

/* The choices behind each filter. "Not sure yet" answers aren't filters, so they're left out. */

const real = <T extends { exclusive?: boolean }>(options: T[]) => options.filter(o => !o.exclusive)

export const SERVICE_CHOICES = real(SUPPORT_TYPES).map(o => ({ id: o.id, label: o.short ?? o.label }))
/** What a practitioner can help with: the start questions' topics, then the rest. */
export const SPECIALTY_CHOICES = [
  ...real(TOPICS).filter(o => o.id !== 'something-else'),
  ...['Sleep', 'Burnout', 'Trauma', 'Anger', 'Confidence', 'Family', 'Parenting', 'Focus and attention', 'Life changes', 'Loneliness'].map(label => ({
    id: label.toLowerCase().replace(/\s+/g, '-'),
    label,
  })),
]
export const LANGUAGE_CHOICES = LANGUAGE_OPTIONS
export const DAY_CHOICES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, id) => ({ id, label }))
export const PROFESSION_CHOICES = [...new Set(directory.map(p => p.profession))].map(p => ({ id: p, label: p }))
export const AVAILABILITY_CHOICES = Object.entries(AVAILABILITY_LABELS).map(([id, label]) => ({ id: id as Availability, label }))
export const SORT_CHOICES = Object.entries(SORT_LABELS).map(([id, label]) => ({ id: id as Sort, label }))

const hour = (h: number) => `${h % 12 || 12}:00 ${h < 12 ? 'am' : 'pm'}`
export const formatHour = hour
/** The top of the fee slider means "that or more". */
export const formatFee = (amount: number) => `${naira(amount)}${amount >= FEE_RANGE[1] ? ' or more' : ''}`

export const labelsOf = (choices: { id: string; label: string }[], ids: string[]) => choices.filter(c => ids.includes(c.id)).map(c => c.label)
