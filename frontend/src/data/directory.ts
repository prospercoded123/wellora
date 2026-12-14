import { samplePractitioners } from './samplePractitioners'
import emeka from '@/assets/photos/practitioners/emeka.webp'
import ngozi from '@/assets/photos/practitioners/ngozi.webp'
import { slug } from '@/lib/chat'
import type { Practitioner } from '@/lib/directory'

/*
 * Made-up directory until GET /v1/practitioners is wired (frontend/gaps.md). Fictional people with
 * generated photos; ratings are invented. Replace before launch.
 */

const [adaeze, ibrahim, funmi, tunde] = samplePractitioners
const CODES: Record<string, string> = { English: 'en', Pidgin: 'pcm', Yoruba: 'yo', Igbo: 'ig', Hausa: 'ha' }
const DAY = 86_400_000
const inDays = (days: number) => new Date(Date.now() + days * DAY)

type Extra = Omit<Practitioner, 'id' | 'name' | 'profession' | 'photo' | 'languages' | 'services'> & { fee: number; online?: boolean }

function entry(person: { name: string; profession: string; photo: string; languages: string[] }, { fee, online, ...rest }: Extra): Practitioner {
  const type = person.profession === 'Psychologist' ? 'psychology' : 'occupational_therapy'
  const offer = { type, feeKobo: fee * 100, durationMinutes: 50 } as const
  return {
    id: slug(person.name),
    name: person.name,
    profession: person.profession,
    photo: person.photo,
    languages: person.languages.map(language => CODES[language]),
    services: online ? [offer, { ...offer, type: 'online_test' }] : [offer],
    ...rest,
  }
}

export const directory: Practitioner[] = [
  entry(adaeze, { bio: 'I help people make sense of stress and worry, one manageable step at a time.', fee: adaeze.fee, online: true, specialties: ['stress', 'worry-or-anxiety', 'low-mood', 'sleep', 'confidence'], times: ['weekday-mornings', 'weekday-evenings'], nextAvailableAt: inDays(1), rating: 4.8, ratingCount: 41 }),
  entry(ibrahim, { bio: 'I work with adults through pressure at work or school, and through loss.', fee: ibrahim.fee, online: true, specialties: ['work-or-study', 'stress', 'grief', 'burnout', 'life-changes'], times: ['weekday-evenings', 'weekends'], nextAvailableAt: inDays(3), rating: 4.6, ratingCount: 28 }),
  entry(funmi, { bio: 'I help you build daily routines that hold up when work gets heavy.', fee: funmi.fee, specialties: ['work-or-study', 'stress', 'focus-and-attention', 'burnout'], times: ['weekday-mornings'], nextAvailableAt: inDays(2), rating: 4.9, ratingCount: 19 }),
  entry(tunde, { bio: 'I support people rebuilding habits and relationships after a hard stretch.', fee: tunde.fee, specialties: ['relationships', 'low-mood', 'anger', 'family'], times: ['weekends'], nextAvailableAt: inDays(6), rating: 4.3, ratingCount: 12 }),
  entry(
    { name: 'Ngozi Eze', profession: 'Psychologist', photo: ngozi, languages: ['English', 'Igbo', 'Pidgin'] },
    { fee: 14000, bio: 'I offer a calm space to talk about relationships and the worries around them.', specialties: ['relationships', 'worry-or-anxiety', 'loneliness', 'parenting'], times: ['weekday-evenings', 'weekends'], nextAvailableAt: inDays(0), ratingCount: 2, rating: 5 },
  ),
  entry(
    { name: 'Emeka Nwosu', profession: 'Occupational therapist', photo: emeka, languages: ['English', 'Igbo'] },
    { fee: 11000, bio: 'I work on practical skills for focus, rest and everyday tasks.', specialties: ['stress', 'work-or-study', 'sleep', 'focus-and-attention'], times: ['weekday-mornings', 'weekends'], nextAvailableAt: inDays(9), rating: 4.1, ratingCount: 8 },
  ),
]
