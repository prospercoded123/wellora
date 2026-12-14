/*
 * The start questions (PRD FR-8: need, service, language, session times, budget; FR-78 language filter).
 * Copy: docs/design/copy/client/02-preferences.md. Language ids match the backend
 * (client-preference.dto.ts); the other ids are front-end only until there is a fixed list.
 */

/** `exclusive` clears the other picks ("Not sure yet"). `onHome` shows it as a tile on the home page. */
export type Option = { id: string; label: string; short?: string; exclusive?: boolean; onHome?: boolean }

export const TOPICS: Option[] = [
  { id: 'stress', label: 'Stress', onHome: true },
  { id: 'low-mood', label: 'Low mood', onHome: true },
  { id: 'worry-or-anxiety', label: 'Worry or anxiety', onHome: true },
  { id: 'relationships', label: 'Relationships', onHome: true },
  { id: 'work-or-study', label: 'Work or study', onHome: true },
  { id: 'grief', label: 'Grief' },
  { id: 'something-else', label: 'Something else' },
  { id: 'not-sure', label: 'Not sure yet', exclusive: true, onHome: true },
]

export type SupportType = 'psychology' | 'occupational_therapy' | 'online_test'

export const SUPPORT_TYPES: Option[] = [
  { id: 'psychology', label: 'Talk therapy with a psychologist', short: 'Psychologist' },
  { id: 'occupational_therapy', label: 'Occupational therapy', short: 'Occupational' },
  { id: 'online_test', label: 'An online test', short: 'Online test' },
  { id: 'not-sure', label: 'Not sure yet', exclusive: true },
]

export const LANGUAGE_OPTIONS: Option[] = [
  { id: 'en', label: 'English', short: 'En' },
  { id: 'pcm', label: 'Nigerian Pidgin', short: 'Pid' },
  { id: 'yo', label: 'Yoruba', short: 'Yo' },
  { id: 'ig', label: 'Igbo', short: 'Ig' },
  { id: 'ha', label: 'Hausa', short: 'Ha' },
]

export const TIME_IDS = { mornings: 'weekday-mornings', evenings: 'weekday-evenings', weekends: 'weekends' } as const

export const SESSION_TIMES: Option[] = [
  { id: TIME_IDS.mornings, label: 'Weekday mornings' },
  { id: TIME_IDS.evenings, label: 'Weekday evenings' },
  { id: TIME_IDS.weekends, label: 'Weekends' },
]

/** The parts of the profile preview, one per question. */
export const PREVIEW_SECTIONS = { topics: 'topics', support: 'support', languages: 'languages', times: 'times', budget: 'budget' } as const
export type PreviewSection = (typeof PREVIEW_SECTIONS)[keyof typeof PREVIEW_SECTIONS]

export type Answers = {
  topics: string[]
  support: string[]
  languages: string[]
  onlyMyLanguage: boolean
  times: string[]
  budgetMin: string
  budgetMax: string
}

export const NO_ANSWERS: Answers = { topics: [], support: [], languages: [], onlyMyLanguage: false, times: [], budgetMin: '', budgetMax: '' }

/** The query key the home page tiles use to pre-pick a topic. */
export const TOPIC_PARAM = 'topic'
