/** Home page section ids, for in-page links. Each must match the `id` on its section. */
export const SECTIONS = {
  top: 'top',
  verification: 'verification',
  practitioners: 'practitioners',
  howItWorks: 'how-it-works',
  pricing: 'pricing',
  faq: 'faq',
  forPractitioners: 'for-practitioners',
} as const

export type SectionId = (typeof SECTIONS)[keyof typeof SECTIONS]

/** In-page link to a home section, e.g. `#pricing`. */
export const sectionHref = (id: SectionId) => `#${id}`
