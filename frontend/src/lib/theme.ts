import { useSyncExternalStore } from 'react'

/*
 * Light and dark themes. The colours live in index.css (:root is dark, [data-theme='light'] overrides).
 * The reader's choice is kept in localStorage; dark until they pick.
 */

export const THEMES = { dark: 'dark', light: 'light' } as const
export type Theme = (typeof THEMES)[keyof typeof THEMES]

const STORAGE_KEY = 'wellora-theme'
const listeners = new Set<() => void>()

const read = (): Theme => (document.documentElement.dataset.theme === THEMES.light ? THEMES.light : THEMES.dark)

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme
  listeners.forEach(notify => notify())
}

/** Storage can be blocked (private mode, strict settings): the choice then lasts for this visit only. */
export function initTheme() {
  let saved: string | null = null
  try {
    saved = localStorage.getItem(STORAGE_KEY)
  } catch {
    // Blocked storage: stay on the default.
  }
  apply(saved === THEMES.light ? THEMES.light : THEMES.dark)
}

function setTheme(theme: Theme) {
  apply(theme)
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Blocked storage: nothing to keep.
  }
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, read)
  return { theme, toggle: () => setTheme(theme === THEMES.dark ? THEMES.light : THEMES.dark) }
}
