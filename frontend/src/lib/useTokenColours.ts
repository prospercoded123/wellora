import { useEffect, useState } from 'react'

/** Resolved values of CSS colour tokens, for canvas and WebGL code that can't read var(). Null until mounted. */
/** Pass `theme` for tokens that change with it, so they are read again. */
export function useTokenColours(names: string[], theme?: string) {
  const [values, setValues] = useState<string[] | null>(null)
  const key = names.join()
  useEffect(() => {
    const css = getComputedStyle(document.documentElement)
    setValues(key.split(',').map(n => css.getPropertyValue(n).trim()))
  }, [key, theme])
  return values
}
