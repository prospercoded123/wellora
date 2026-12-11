import { useEffect, useState } from 'react'

/**
 * True while the reader scrolls up, once they are past the element with `afterId`
 * (or one screen down if it isn't on the page). False when scrolling down or back near the top.
 */
export function useScrollUpReveal(afterId: string, minDelta = 6) {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    let last = window.scrollY
    let frame = 0
    const update = () => {
      frame = 0
      const y = window.scrollY
      const after = document.getElementById(afterId)
      const start = after ? after.offsetTop + after.offsetHeight : window.innerHeight
      const delta = y - last
      if (y < start) setShown(false)
      else if (delta <= -minDelta) setShown(true)
      else if (delta >= minDelta) setShown(false)
      if (Math.abs(delta) >= minDelta) last = y
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    window.addEventListener('scroll', schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
    }
  }, [afterId, minDelta])

  return shown
}
