import { CheckCircleIcon } from '@phosphor-icons/react'

/** A line that says what just happened. It stays in the page, hidden, so screen readers hear changes. */
export default function Notice({ text }: { text: string }) {
  return (
    <p role="status" className={text ? 'settle-in mt-3 flex items-center gap-2 rounded-input border border-border px-4 py-2.5 text-small' : 'sr-only'}>
      {text && <CheckCircleIcon size={18} weight="fill" className="shrink-0 text-positive" aria-hidden />}
      {text}
    </p>
  )
}
