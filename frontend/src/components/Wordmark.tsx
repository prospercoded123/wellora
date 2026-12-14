import { THEMES, useTheme } from '@/lib/theme'

type WordmarkProps = {
  /** The white wordmark file. */
  src: string
  width: number
  height: number
  className?: string
  /** For surfaces that stay white in both themes (the quick bar). */
  onLight?: boolean
  lazy?: boolean
}

/** The white wordmark on dark surfaces; on light ones the same file used as a mask and filled in brand blue. */
export default function Wordmark({ src, width, height, className = '', onLight = false, lazy = false }: WordmarkProps) {
  const { theme } = useTheme()
  if (!onLight && theme === THEMES.dark) {
    return <img src={src} alt="" width={width} height={height} loading={lazy ? 'lazy' : undefined} className={className} />
  }
  const mask = `url(${src}) center / contain no-repeat`
  return <span aria-hidden className={`block bg-brand ${className}`} style={{ aspectRatio: `${width} / ${height}`, mask, WebkitMask: mask }} />
}
