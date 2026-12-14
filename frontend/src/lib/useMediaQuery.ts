import { useEffect, useState } from 'react'

/** Live result of a media query. */
/** Matches Tailwind's lg: the dashboard shows its sidebar and month view. */
export const LARGE_SCREEN = '(min-width: 1024px)'

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatches(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return matches
}

export const SMALL_SCREEN = '(max-width: 767px)'
