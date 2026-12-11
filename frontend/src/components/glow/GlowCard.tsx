import type { ReactNode } from 'react'
import BorderGlow from './BorderGlow'
import { prefersReducedMotion } from '@/lib/motion'
import { useInViewOnce } from '@/lib/useInViewOnce'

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
const surfaces: Record<Surface, string> = { ink: 'var(--ink-card)', glass: 'transparent' }

type GlowCardProps = {
  children: ReactNode
  className?: string
  surface?: Surface
}

export default function GlowCard({ children, className = '', surface = 'ink' }: GlowCardProps) {
  const [ref, seen] = useInViewOnce<HTMLDivElement>(0.5)

  return (
    <div ref={ref} className={className}>
      <BorderGlow
        className="h-full"
        backgroundColor={surfaces[surface]}
        borderRadius={20}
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
