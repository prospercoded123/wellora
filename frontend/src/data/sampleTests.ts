import { samplePractitioners } from './samplePractitioners'
import type { TestStatus } from '@/lib/testStore'

/*
 * Made-up tests until the API exists. The questions are stand-ins, not an approved instrument:
 * real content needs clinical and licence approval (PRD GW-5).
 */

const [adaeze, ibrahim] = samplePractitioners

export const ANSWERS = ['Not at all', 'Several days', 'More than half the days', 'Nearly every day']

const QUESTIONS = [
  'Over the last two weeks, how often have you felt tense?',
  'How often has it been hard to switch off?',
  'How often has sleep been difficult?',
  'How often have everyday tasks felt like too much?',
]

export type OnlineTest = {
  id: string
  name: string
  psychologist: string
  purpose: string
  minutes: number
  status: TestStatus
  questions: string[]
  /** Index into ANSWERS for each question answered so far. */
  answers: number[]
}

const test = (id: string, name: string, psychologist: string, status: TestStatus, purpose: string): OnlineTest => ({
  id,
  name,
  psychologist,
  status,
  purpose,
  minutes: 5,
  questions: QUESTIONS,
  answers: [],
})

export const sampleTests: OnlineTest[] = [
  test('t1', 'Stress check-in', adaeze.name, 'open', 'A picture of how the last two weeks have felt.'),
  test('t2', 'Sleep check-in', ibrahim.name, 'submitted', 'How your sleep has been lately.'),
  test('t3', 'Mood check-in', adaeze.name, 'reviewed', 'How your mood has been lately.'),
]

/** A test just booked, ready to take. */
export const newTest = (psychologist: string) => test(`t${Date.now().toString(36)}`, 'Stress check-in', psychologist, 'open', 'A picture of how the last two weeks have felt.')
