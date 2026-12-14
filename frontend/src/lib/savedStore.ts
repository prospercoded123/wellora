import { createStore } from './createStore'

/* Practitioners the reader has bookmarked. Kept for the tab until there's an API for it. */

const store = createStore<string[]>('wellora-saved', () => [])

export const useSaved = store.use
export const toggleSaved = (id: string) => {
  const saved = store.get()
  store.set(saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id])
}
