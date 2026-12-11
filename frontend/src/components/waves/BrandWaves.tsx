import SlicedWaves, { type SlicedWavesProps } from '../SlicedWaves'
import { SMALL_SCREEN, useMediaQuery } from '@/lib/useMediaQuery'
import { useTokenColours } from '@/lib/useTokenColours'

/*
 * Named effect: Sliced waves, in brand colours (sky, aqua, lime) with the hero's settings.
 * Fills its parent; place it in a positioned, aria-hidden box. Lighter on phones (no pointer
 * response, lower resolution). Pauses off screen and is still under reduced motion (SlicedWaves).
 * Pass props to change one block's look, for example `reverse` to swap the colour order.
 */
type BrandWavesProps = Partial<SlicedWavesProps> & { reverse?: boolean }

export default function BrandWaves({ reverse = false, ...overrides }: BrandWavesProps) {
  const colours = useTokenColours(['--block-sky', '--block-aqua', '--block-lime'])
  const small = useMediaQuery(SMALL_SCREEN)
  if (!colours) return null
  const [a, b, c] = reverse ? [...colours].reverse() : colours

  return (
    <SlicedWaves
      color1={a}
      color2={b}
      color3={c}
      ribbons={2}
      spacing={small ? 18 : 26}
      barWidth={0.5}
      ribbonHeight={small ? 0.16 : 0.2}
      spread={small ? 0.82 : 0.74}
      amplitude={small ? 0.035 : 0.045}
      frequency={0.9}
      speed={0.6}
      perspective={0.45}
      curve={0.5}
      blur={0.6}
      glow={1.3}
      brightness={1.45}
      position={0.5}
      grain={0.06}
      fade={0.35}
      mouseInteraction={!small}
      dpr={small ? 1.25 : undefined}
      {...overrides}
    />
  )
}
