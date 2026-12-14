import Logo from '../Logo'
import Scanner from '../Scanner'
import PractitionerCount from './PractitionerCount'
import { THEMES, useTheme } from '@/lib/theme'
import { useTokenColours } from '@/lib/useTokenColours'

/*
 * The left side of the auth pages (desktop): logo, a short promise and the practitioner strip,
 * over a faint Scanner sweep in brand blue, sky and aqua. It stays in the background: low
 * opacity, slow, no pointer or click effects; still under reduced motion (Scanner).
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
            speed={0.25}
            sweepSpeed={0.12}
            opacity={light ? 0.28 : 0.4}
            lightMode={light}
            scanline={false}
            grain={false}
            colorSpread={0.3}
            vignette={0.6}
            mouseInteraction={false}
            clickEffect="none"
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
