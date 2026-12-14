import adaeze from '@/assets/photos/practitioners/adaeze.webp'
import funmi from '@/assets/photos/practitioners/funmi.webp'
import ibrahim from '@/assets/photos/practitioners/ibrahim.webp'
import tunde from '@/assets/photos/practitioners/tunde.webp'

/*
 * Sample practitioners for the home page "Meet some of our practitioners" row.
 * Generated photos of fictional people, for layout and demo only (owner, 2026-12-11).
 * Fees are invented too and only shown in the How it works demo.
 * Replace with real, verified practitioners from the API before launch: never show sample people as real.
 */
export type SamplePractitioner = {
  name: string
  profession: string
  languages: string[]
  photo: string
  /** Example fee per 50-minute session, in naira. Invented for the demo (owner, 2026-12-11). */
  fee: number
}

export const samplePractitioners: SamplePractitioner[] = [
  { name: 'Adaeze Okafor', profession: 'Psychologist', languages: ['English', 'Igbo'], photo: adaeze, fee: 18000 },
  { name: 'Ibrahim Bello', profession: 'Psychologist', languages: ['English', 'Hausa'], photo: ibrahim, fee: 15000 },
  { name: 'Funmilayo Adeyemi', profession: 'Occupational therapist', languages: ['English', 'Yoruba'], photo: funmi, fee: 12000 },
  { name: 'Tunde Okonkwo', profession: 'Occupational therapist', languages: ['English', 'Pidgin'], photo: tunde, fee: 10000 },
]

// TODO: booking isn't built yet. It will live at /app/find/:id/book (docs/design/app-pages.md).
export const BOOK_HREF = '#book'
