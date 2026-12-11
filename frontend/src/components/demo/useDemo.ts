import { useInViewOnce } from '@/lib/useInViewOnce'
import { useScript, type ScriptContext } from '@/lib/useScript'
import { useCursor, type Cursor } from './useCursor'

export type DemoContext<S> = ScriptContext<S> & { cursor: Cursor }

/**
 * One demo scene: its scripted state and the hand that acts it out. The script plays while the
 * scene is `active` and has been seen, starting with the hand resting near the bottom right.
 * Pass the result to <DemoScene demo={...}>.
 */
export function useDemo<S extends object>(
  active: boolean,
  start: S,
  end: S,
  script: (ctx: DemoContext<S>) => Promise<void>,
  onDone?: () => void,
) {
  const cursor = useCursor()
  const [viewRef, seen] = useInViewOnce<HTMLDivElement>(0.6)

  const state = useScript(active && seen, start, end, async ctx => {
    ctx.signal.addEventListener('abort', cursor.hide, { once: true })
    cursor.place(0.82, 0.92)
    await script({ ...ctx, cursor })
  }, onDone)

  return { state, cursor, viewRef }
}

export type Demo = Pick<ReturnType<typeof useDemo>, 'cursor' | 'viewRef'>
