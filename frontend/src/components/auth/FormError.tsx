import { WarningCircleIcon } from '@phosphor-icons/react'

export default function FormError({ message }: { message: string | null }) {
  return (
    <div role="alert" aria-live="polite">
      {message && (
        <p className="mt-4 flex items-start gap-2 rounded-input border border-border px-4 py-3 text-small text-foreground">
          <WarningCircleIcon size={18} className="mt-0.5 shrink-0" aria-hidden />
          {message}
        </p>
      )}
    </div>
  )
}
