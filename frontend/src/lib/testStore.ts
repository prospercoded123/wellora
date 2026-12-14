import { createStore } from './createStore'
import { newTest, sampleTests, type OnlineTest } from '@/data/sampleTests'

/* The client's online tests (PRD FR-34 to FR-39). Scores never reach the client (FR-37). */

export const TEST_STATUS = { open: 'open', submitted: 'submitted', reviewed: 'reviewed' } as const
export type TestStatus = (typeof TEST_STATUS)[keyof typeof TEST_STATUS]

const store = createStore<OnlineTest[]>('wellora-tests', () => sampleTests)
const update = (id: string, patch: Partial<OnlineTest>) => store.set(store.get().map(t => (t.id === id ? { ...t, ...patch } : t)))

export const useTests = store.use
export const addTest = (psychologist: string) => store.set([newTest(psychologist), ...store.get()])
/** Answers save as they go (FR-36). */
export const saveAnswers = (id: string, answers: number[]) => update(id, { answers })
export const submitTest = (id: string) => update(id, { status: TEST_STATUS.submitted })
