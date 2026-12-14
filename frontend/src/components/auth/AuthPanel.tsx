import Logo from '../Logo'
import Scanner from '../Scanner'
import PractitionerCount from './PractitionerCount'
import { THEMES, useTheme } from '@/lib/theme'
import { useTokenColours } from '@/lib/useTokenColours'

/*
 * The left side of the auth pages (desktop): logo, a short promise and the practitioner strip,
 * over Scanner sweeps in brand blue, sky and aqua. Several scans run at once; the lines bend
 * round the pointer and a click sends a ring through them. Still under reduced motion (Scanner).
 */
export default function AuthPanel() {
  const { theme } = useTheme()
  const light = theme === THEMES.light
  const colours = useTokenColours(['--brand', '--block-sky', '--block-aqua'])

  return (
    <aside className="relative hidden overflow-hidden rounded-block bg-card ring-1 ring-foreground/10 lg:flex lg:flex-col lg:justify-between lg:p-8">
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
      <div className="relative">
        <Logo />
      </div>
      <div className="relative">
        <p className="text-[28px] leading-[1.2] text-foreground">Talk to someone qualified. Privately.</p>
        <p className="mt-3 max-w-[46ch] text-body text-muted-foreground">
          Sessions are never recorded. Practitioners don't see your email or phone number. You choose what to share.
        </p>
        <PractitionerCount className="mt-6" />
      </div>
    </aside>
  )
}
