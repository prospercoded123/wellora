/* Made-up reviews until the API exists. Shown as "Verified client" with no name (FR-58). */

export type Review = { id: string; stars: number; text: string; when: string }

export const sampleReviews: Review[] = [
  { id: 'r1', stars: 5, text: 'I felt listened to from the first session, and I left with something small I could try.', when: 'November 2026' },
  { id: 'r2', stars: 4, text: 'Calm and clear. Booking and joining were easy.', when: 'October 2026' },
]
