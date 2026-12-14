import { PhoneIcon } from '@phosphor-icons/react'
import { ROUTES } from '@/lib/routes'

const tones = {
  dark: 'border-foreground/60 text-foreground hover:border-foreground hover:bg-foreground/10',
  light: 'border-ink/30 text-ink hover:border-ink/60 hover:bg-ink/5',
}

/** "Need help now?": one tap to crisis help. `compact` is icon only; `onLight` for white surfaces. */
export default function CrisisButton({ compact = false, onLight = false, className = '' }: { compact?: boolean; onLight?: boolean; className?: string }) {
  return (
    <a
      href={ROUTES.crisis}
      className={`inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-btn border px-2.5 text-[13.5px] font-medium transition-colors ${tones[onLight ? 'light' : 'dark']} ${className}`}
      aria-label={compact ? 'Need help now?' : undefined}
    >
      <PhoneIcon size={13} aria-hidden="true" />
      {!compact && <span>Need help now?</span>}
    </a>
  )
}
