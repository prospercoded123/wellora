import { useState } from 'react'

const STORAGE_KEY = 'wellora-sidebar'
const MODES = { pinned: 'pinned', auto: 'auto' } as const

/** Whether the dashboard sidebar stays open (the default) or collapses to icons. Kept between visits. */
export function useSidebarPin() {
  const [pinned, setPinned] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== MODES.auto
    } catch {
      return true
    }
  })

  const toggle = () => {
    const next = !pinned
    setPinned(next)
    try {
      localStorage.setItem(STORAGE_KEY, next ? MODES.pinned : MODES.auto)
    } catch {
      // Blocked storage: the choice lasts until the page changes.
    }
  }

  return { pinned, toggle }
}
