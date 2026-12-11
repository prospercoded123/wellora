export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A random whole number of ms between min and max, so scripted waits never feel machine-even. */
export const jitter = (min: number, max: number) => Math.round(min + Math.random() * (max - min))

/** Human keystroke rhythm: uneven gaps, longer after punctuation and now and then after a word. */
export function keyDelay(ch: string) {
  if (ch === '.' || ch === ',') return 160 + Math.random() * 100
  if (ch === ' ' && Math.random() < 0.1) return 90 + Math.random() * 80
  return 18 + Math.random() * 27
}

/** setTimeout as a promise that rejects when the signal aborts, so a scripted sequence can be cancelled. */
export function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason)
    const id = setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(id)
        reject(signal.reason)
      },
      { once: true },
    )
  })
}
