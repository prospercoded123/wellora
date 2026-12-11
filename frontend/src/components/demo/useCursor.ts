import { useMemo, useRef } from 'react'
import { jitter, wait } from '@/lib/motion'

/*
 * Drives the demo cursor (named effect: Demo hand). Targets are elements inside the stage marked
 * data-cursor="name". Moves the way a hand does: quick start, slow landing, never dead centre,
 * longer trips take longer, and a short pause on the target before the press.
 * Writes styles straight to the pointer element, so moving it never re-renders the scene.
 */

export type Cursor = ReturnType<typeof useCursor>

export function useCursor() {
  const stageRef = useRef<HTMLDivElement>(null)
  const pointerRef = useRef<HTMLDivElement>(null)
  const pos = useRef({ x: 0, y: 0 })

  return useMemo(() => {
    const put = (x: number, y: number, ms: number) => {
      const p = pointerRef.current
      if (!p) return
      p.style.transition = ms
        ? `transform ${ms}ms cubic-bezier(0.25, 0.8, 0.3, 1), opacity 200ms ease-out`
        : 'opacity 200ms ease-out'
      p.style.transform = `translate(${x}px, ${y}px)`
      p.style.opacity = '1'
      pos.current = { x, y }
    }

    // Centre of a target in stage pixels, nudged off centre. Undoes any scale on the card around it.
    const locate = (target: string) => {
      const stage = stageRef.current
      const el = stage?.querySelector<HTMLElement>(`[data-cursor="${target}"]`)
      if (!stage || !el) return null
      const s = stage.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      const k = stage.offsetWidth / s.width || 1
      const spread = (size: number) => (Math.random() - 0.5) * Math.min(size * 0.35, 18)
      return {
        x: (r.left - s.left + r.width / 2 + spread(r.width)) * k,
        y: (r.top - s.top + r.height / 2 + spread(r.height)) * k,
      }
    }

    const cursor = {
      stageRef,
      pointerRef,

      /** Jump to a spot (fractions of the stage) without travel, for the start of a run. */
      place(fx: number, fy: number) {
        const stage = stageRef.current
        if (stage) put(stage.offsetWidth * fx, stage.offsetHeight * fy, 0)
      },

      async to(target: string, signal: AbortSignal) {
        const next = locate(target)
        if (!next) return
        const dist = Math.hypot(next.x - pos.current.x, next.y - pos.current.y)
        const ms = Math.round(Math.min(1100, 320 + dist * 1.1))
        put(next.x, next.y, ms)
        await wait(ms, signal)
      },

      async press(signal: AbortSignal) {
        const p = pointerRef.current
        if (!p) return
        p.dataset.press = ''
        p.querySelector('.demo-hand-ripple')?.animate(
          [
            { opacity: 0.9, transform: 'scale(0.4)' },
            { opacity: 0, transform: 'scale(1.6)' },
          ],
          { duration: 420, easing: 'ease-out' },
        )
        await wait(130, signal)
        delete p.dataset.press
        await wait(90, signal)
      },

      /** Travel, settle on the target for a beat, press. */
      async click(target: string, signal: AbortSignal) {
        await cursor.to(target, signal)
        await wait(jitter(120, 300), signal)
        await cursor.press(signal)
      },

      hide() {
        if (pointerRef.current) pointerRef.current.style.opacity = '0'
      },
    }
    return cursor
  }, [])
}
