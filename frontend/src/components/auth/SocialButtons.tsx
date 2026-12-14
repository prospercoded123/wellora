import { AppleLogoIcon, GoogleLogoIcon } from '@phosphor-icons/react'
import OutlineButton from '../OutlineButton'
import { AUTH_PROVIDERS, type AuthProvider } from '@/lib/auth'

const providers = [
  { id: AUTH_PROVIDERS.google, label: 'Continue with Google', icon: GoogleLogoIcon },
  { id: AUTH_PROVIDERS.apple, label: 'Continue with Apple', icon: AppleLogoIcon },
]

/** Google and Apple, then the "or" line before the email form. */
export default function SocialButtons({ onPick, disabled }: { onPick: (provider: AuthProvider) => void; disabled?: boolean }) {
  return (
    <>
      <div className="flex flex-col gap-3">
        {providers.map(({ id, label, icon: ProviderIcon }) => (
          <OutlineButton key={id} disabled={disabled} onClick={() => onPick(id)} className="justify-center bg-muted">
            <ProviderIcon size={18} weight="bold" aria-hidden />
            {label}
          </OutlineButton>
        ))}
      </div>
      <p className="my-6 flex items-center gap-4 text-small text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        or
      </p>
    </>
  )
}
