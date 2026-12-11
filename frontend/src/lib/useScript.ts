import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion, wait } from './motion'

export type ScriptContext<S> = {
  set: (patch: Partial<S>) => void
  wait: (ms: number) => Promise<void>
  signal: AbortSignal
}

/**
 * Scripted state for a demo scene. Each time `play` turns true the scene resets to `start` and the
 * script runs. If `play` turns false mid-run the run stops and the scene jumps to `end`, so a scene
 * that is covered or scrolled past never sits half done. Under reduced motion it shows `end` only.
 */
export function useScript<S extends object>(
  play: boolean,
  start: S,
  end: S,
  script: (ctx: ScriptContext<S>) => Promise<void>,
  /** Called when a run plays to the end (not when it is stopped). */
  onDone?: () => void,
) {
  const [state, setState] = useState<S>(() => (prefersReducedMotion() ? end : start))
  const scriptRef = useRef(script)
  const onDoneRef = useRef(onDone)
  const ranRef = useRef(false)

  useEffect(() => {
    scriptRef.current = script
    onDoneRef.current = onDone
  })

  useEffect(() => {
    if (prefersReducedMotion()) return
    const ctrl = new AbortController()
    const { signal } = ctrl
    const ctx: ScriptContext<S> = {
      set: patch => setState(s => ({ ...s, ...patch })),
      wait: ms => wait(ms, signal),
      signal,
    }

    ;(async () => {
      await wait(0, signal)
      if (!play) {
        if (ranRef.current) setState(end)
        return
      }
      ranRef.current = true
      setState(start)
      await scriptRef.current(ctx)
      onDoneRef.current?.()
    })().catch(() => {}) // aborted

    return () => ctrl.abort()
    // start and end are module constants in every scene, so only play restarts the run
  }, [play])

  return state
}
