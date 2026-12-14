import { homeHref } from './routes'

/** Home page section ids, for in-page links. Each must match the `id` on its section. */
export const SECTIONS = {
  top: 'top',
  verification: 'verification',
  practitioners: 'practitioners',
  howItWorks: 'how-it-works',
  privacy: 'privacy',
  pricing: 'pricing',
  faq: 'faq',
  forPractitioners: 'for-practitioners',
} as const

export type SectionId = (typeof SECTIONS)[keyof typeof SECTIONS]

/** In-page link to a home section, e.g. `#pricing`. */
export const sectionHref = (id: SectionId) => `#${id}`

/** "Find a practitioner" goes to Meet some practitioners until the directory exists. */
export const findPractitionerHref = () => homeHref(sectionHref(SECTIONS.practitioners))
