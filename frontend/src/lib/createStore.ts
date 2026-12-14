import { useSyncExternalStore } from 'react'

/**
 * A small shared store kept for the browser tab (sessionStorage), so moving between pages loses
 * nothing. It stands in for the API: replace a store's writes with calls when the routes exist.
 * `reviver` rebuilds values JSON can't hold, such as dates.
 */
export function createStore<T>(key: string, initial: () => T, reviver?: (key: string, value: unknown) => unknown) {
  const listeners = new Set<() => void>()

  const load = (): T => {
    try {
      const saved = sessionStorage.getItem(key)
      if (saved) return JSON.parse(saved, reviver) as T
    } catch {
      // Blocked or unreadable storage: start from the beginning.
    }
    return initial()
  }

  let value = load()

  const get = () => value
  const set = (next: T) => {
    value = next
    try {
      sessionStorage.setItem(key, JSON.stringify(next))
    } catch {
      // Full or blocked storage: the change lasts until the page does.
    }
    listeners.forEach(notify => notify())
  }
  const subscribe = (notify: () => void) => {
    listeners.add(notify)
    return () => {
      listeners.delete(notify)
    }
  }
  const use = () => useSyncExternalStore(subscribe, get)

  return { get, set, use }
}
