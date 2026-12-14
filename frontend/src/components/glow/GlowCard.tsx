import type { ReactNode } from 'react'
import BorderGlow from './BorderGlow'
import { prefersReducedMotion } from '@/lib/motion'
import { useInViewOnce } from '@/lib/useInViewOnce'
import { THEMES, useTheme } from '@/lib/theme'

/*
 * GlowCard: an ink card whose border lights up near the pointer (named effect "Edge glow",
 * React Bits BorderGlow). Colours come from the tokens. On first view it sweeps once,
 * so touch screens see the effect too; reduced motion skips the sweep.
 */

// --block-sky as "H S L", the form BorderGlow wants for its outer glow.
const SKY_HSL = '203 100 70'
const MESH = ['var(--block-sky)', 'var(--block-aqua)', 'var(--block-lime)']

// "ink": an opaque --ink-card surface. "glass": see-through, for wrapping a <Glass> panel.
type Surface = 'ink' | 'glass'
// fill: strength of the colour wash inside the lit edge. On glass nothing solid softens it, so it runs lower.
const surfaces: Record<Surface, { background: string; fill: number }> = {
  ink: { background: 'var(--card)', fill: 0.5 },
  glass: { background: 'transparent', fill: 0.15 },
}

type GlowCardProps = {
  children: ReactNode
  className?: string
  surface?: Surface
}

export default function GlowCard({ children, className = '', surface = 'ink' }: GlowCardProps) {
  const [ref, seen] = useInViewOnce<HTMLDivElement>(0.5)
  const { theme } = useTheme()

  return (
    <div ref={ref} className={className}>
      <BorderGlow
        className="h-full"
        backgroundColor={surfaces[surface].background}
        fillOpacity={surfaces[surface].fill}
        borderRadius={20}
        light={theme === THEMES.light}
        glowColor={SKY_HSL}
        colors={MESH}
        glowRadius={32}
        glowIntensity={0.9}
        edgeSensitivity={28}
        coneSpread={22}
        animated={seen && !prefersReducedMotion()}
      >
        {children}
      </BorderGlow>
    </div>
  )
}
