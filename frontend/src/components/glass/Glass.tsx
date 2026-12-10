import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import GlassSurface from './GlassSurface'

/*
 * Glass: the one way to put a glass background behind content.
 * Wraps React Bits GlassSurface with Wellora defaults so screens pick a tone and a radius,
 * never filter numbers.
 *
 * Glass only shows what is behind it. Put it over light, colour or motion
 * (the hero waves, a glow); over a flat colour it reads as a faint tinted panel.
 *
 * Default is frosted glass (CSS blur): cheap everywhere.
 * `refract` turns on bent edges (SVG displacement filter). It is expensive: the browser re-runs it
 * every frame whenever anything on the page animates (measured 2026-12-10: hero with waves fell from
 * 57 to 11 fps). Use it only on pages with no running animation. Even then it is skipped on phones
 * and under reduced motion.
 */

type Radius = 'card' | 'tile' | 'block' | 'pill'
type Tone = 'clear' | 'frost'

const radii: Record<Radius, number> = { card: 20, tile: 20, block: 32, pill: 9999 }

const tones = {
  // Mostly clear, strong edge bend: for showing off what is behind (the hero cards).
  clear: { backgroundOpacity: 0.06, displace: 0.4, distortionScale: -120, blur: 11, saturation: 1.3 },
  // Softer and more opaque: for panels that hold text.
  frost: { backgroundOpacity: 0.16, displace: 2, distortionScale: -80, blur: 14, saturation: 1.1 },
} as const

function useRichGlass() {
  const query = '(min-width: 768px) and (prefers-reduced-motion: no-preference)'
  const [rich, setRich] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setRich(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return rich
}

export type GlassProps = {
  children?: ReactNode
  tone?: Tone
  radius?: Radius
  className?: string
  style?: CSSProperties
  /** Bent edges. Expensive; never over animated content. See note above. */
  refract?: boolean
}

export default function Glass({ children, tone = 'clear', radius = 'card', className = '', style, refract = false }: GlassProps) {
  const rich = useRichGlass()
  return (
    <GlassSurface
      width="100%"
      height="100%"
      borderRadius={radii[radius]}
      refraction={refract && rich}
      borderWidth={0.06}
      brightness={50}
      opacity={0.93}
      {...tones[tone]}
      className={className}
      style={{ colorScheme: 'dark', ...style }}
    >
      {children}
    </GlassSurface>
  )
}
