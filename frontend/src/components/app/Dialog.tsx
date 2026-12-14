import { useEffect, useId, useRef, type ReactNode } from 'react'
import { XIcon } from '@phosphor-icons/react'

type DialogProps = { title: string; onClose: () => void; children: ReactNode; className?: string; hideTitle?: boolean }

/** A modal on the native <dialog>, which traps focus and closes on Escape. A tap on the dimmed page closes it. */
export default function Dialog({ title, onClose, children, className = 'max-w-[440px]', hideTitle = false }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={e => {
        e.preventDefault()
        onClose()
      }}
      onClick={e => e.target === ref.current && onClose()}
      className={`step-swap m-auto w-[calc(100%-32px)] rounded-card border border-border bg-card p-0 text-foreground shadow-[0_8px_32px_var(--device-shadow)] backdrop:bg-ink/60 ${className}`}
    >
      <h2 id={titleId} className={hideTitle ? 'sr-only' : 'pl-6 pr-14 pt-6 text-h3 font-normal'}>
        {title}
      </h2>
      {!hideTitle && (
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-4 grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground">
          <XIcon size={18} aria-hidden />
        </button>
      )}
      {children}
    </dialog>
  )
}
