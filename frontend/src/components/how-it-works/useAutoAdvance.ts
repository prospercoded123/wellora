import { useCallback, useEffect, useRef, type RefObject } from 'react'
import type { ScrollStackHandle } from '../scroll-stack/ScrollStack'

const PAUSE_MS = 1500 // time on the finished screen before the next card comes in

/**
 * Named effect: Step advance. When a demo finishes, wait a beat on its finished screen, then glide
 * the page until the next card lands on the stack. Never fights the reader: any wheel, touch,
 * pointer press or key during the pause cancels it, it only moves while the section fills the
 * middle of the screen and that card is still on top, and it stops after the last card.
 */
export function useAutoAdvance(
  count: number,
  stackRef: RefObject<ScrollStackHandle | null>,
  sectionRef: RefObject<HTMLElement | null>,
  activeRef: RefObject<number>,
) {
  const timer = useRef(0)

  useEffect(() => {
    const cancel = () => window.clearTimeout(timer.current)
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
    inputs.forEach(type => window.addEventListener(type, cancel, { passive: true }))
    return () => {
      cancel()
      inputs.forEach(type => window.removeEventListener(type, cancel))
    }
  }, [])

  return useCallback(
    (index: number) => {
      if (index >= count - 1) return
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        const section = sectionRef.current
        if (!section || activeRef.current !== index) return
        const rect = section.getBoundingClientRect()
        const middle = window.innerHeight / 2
        if (rect.top > middle || rect.bottom < middle) return
        stackRef.current?.scrollToItem(index + 1)
      }, PAUSE_MS)
    },
    [count, stackRef, sectionRef, activeRef],
  )
}
