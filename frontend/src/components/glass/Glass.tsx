import type { CSSProperties, ReactNode } from 'react'

/*
 * Glass: the one way to put a glass background behind content.
 * Plain CSS frosted glass (backdrop blur, a faint white tint, a diagonal sheen and a bright rim).
 * The look lives in `.glass` (index.css); screens pick a tone and a radius, never filter values.
 *
 * Glass only shows what is behind it. Put it over light, colour or motion (the hero waves, a glow);
 * over a flat colour it reads as a faint tinted panel.
 *
 * 2026-12-11: replaced React Bits GlassSurface (SVG refraction, off by default for performance)
 * with this, keeping the frosted look it already showed.
 */

type Radius = 'card' | 'tile' | 'block' | 'pill'
type Tone = 'clear' | 'frost'

const radii: Record<Radius, string> = {
  card: 'rounded-card',
  tile: 'rounded-tile',
  block: 'rounded-block',
  pill: 'rounded-btn',
}

// clear: mostly see-through, for showing off what is behind (the hero cards). frost: more opaque, for text panels.
const tones: Record<Tone, string> = { clear: 'glass-clear', frost: 'glass-frost' }

export type GlassProps = {
  children?: ReactNode
  tone?: Tone
  radius?: Radius
  className?: string
  style?: CSSProperties
}

export default function Glass({ children, tone = 'clear', radius = 'card', className = '', style }: GlassProps) {
  return (
    <div className={`glass ${tones[tone]} ${radii[radius]} h-full w-full ${className}`} style={style}>
      <div className="relative z-[1] flex h-full w-full items-center justify-center rounded-[inherit] p-2">{children}</div>
    </div>
  )
}
