import { useState } from 'react'

/** Runs one auth call: tracks the wait, and keeps the error message to show. */
export function useAuthAction() {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async (action: () => Promise<void>, onDone?: () => void) => {
    setError(null)
    setBusy(true)
    try {
      await action()
      onDone?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return { error, busy, run }
}
