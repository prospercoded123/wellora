import Logo from '../Logo'
import PanelScanner from '../PanelScanner'
import PractitionerCount from './PractitionerCount'

/*
 * The left side of the auth pages (desktop): logo, a short promise and the practitioner strip,
 * over the PanelScanner background.
 */
export default function AuthPanel() {
  return (
    <aside className="relative hidden overflow-hidden rounded-block bg-card ring-1 ring-foreground/10 lg:flex lg:flex-col lg:justify-between lg:p-8">
      <PanelScanner />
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
