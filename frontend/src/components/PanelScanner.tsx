import Scanner from './Scanner'
import { THEMES, useTheme } from '@/lib/theme'
import { useTokenColours } from '@/lib/useTokenColours'

/*
 * The background of a side panel: Scanner sweeps in brand blue, sky and aqua. Several scans run at
 * once; the lines bend round the pointer and a click sends a ring through them. Still under reduced
 * motion (Scanner). Fills its positioned parent.
 */
export default function PanelScanner() {
  const { theme } = useTheme()
  const light = theme === THEMES.light
  const colours = useTokenColours(['--brand', '--block-sky', '--block-aqua'])

  return (
    <>
      {colours && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Scanner
            color1={colours[0]}
            color2={colours[1]}
            color3={light ? colours[0] : colours[2]}
            speed={0.5}
            sweepSpeed={0.22}
            // Scans sit close with long tails, so several are on screen at once.
            sweepWidth={0.6}
            trail={0.75}
            bandDensity={13}
            lineWidth={1.5}
            glow={0.9}
            brightness={1.25}
            opacity={light ? 0.55 : 0.8}
            lightMode={light}
            scanline={false}
            grain={false}
            colorSpread={0.3}
            vignette={0.35}
          />
        </div>
      )}
    </>
  )
}
