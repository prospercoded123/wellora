import adaeze from '@/assets/photos/practitioners/adaeze.webp'
import funmi from '@/assets/photos/practitioners/funmi.webp'
import ibrahim from '@/assets/photos/practitioners/ibrahim.webp'
import tunde from '@/assets/photos/practitioners/tunde.webp'

/*
 * Sample practitioners for the home page "Meet some of our practitioners" row.
 * Generated photos of fictional people, for layout and demo only (owner, 2026-12-11).
 * Replace with real, verified practitioners from the API before launch: never show sample people as real.
 */
export type SamplePractitioner = {
  name: string
  profession: string
  languages: string[]
  photo: string
}

export const samplePractitioners: SamplePractitioner[] = [
  { name: 'Adaeze Okafor', profession: 'Psychologist', languages: ['English', 'Igbo'], photo: adaeze },
  { name: 'Ibrahim Bello', profession: 'Psychologist', languages: ['English', 'Hausa'], photo: ibrahim },
  { name: 'Funmilayo Adeyemi', profession: 'Occupational therapist', languages: ['English', 'Yoruba'], photo: funmi },
  { name: 'Tunde Okonkwo', profession: 'Occupational therapist', languages: ['English', 'Pidgin'], photo: tunde },
]
