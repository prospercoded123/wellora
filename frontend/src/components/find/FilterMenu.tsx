import { useCallback, useState, type ReactNode } from 'react'
import { CaretDownIcon } from '@phosphor-icons/react'
import Popover from '../app/Popover'

/** A filter button that opens its choices beside it. `value` shows what's picked. */
export default function FilterMenu({ label, value, children }: { label: string; value: string | null; children: ReactNode }) {
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const close = useCallback(() => setAnchor(null), [])

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={Boolean(anchor)}
        onClick={e => setAnchor(e.currentTarget.getBoundingClientRect())}
        className={`flex h-11 min-w-0 items-center justify-between gap-2 rounded-input border bg-card px-3 text-left ${value ? 'border-link' : 'border-border hover:border-foreground/40'}`}
      >
        <span className="min-w-0 leading-tight">
          <span className="block text-caption text-subtle">{label}</span>
          <span className="block truncate text-small font-medium">{value ?? 'Any'}</span>
        </span>
        <CaretDownIcon size={14} className="shrink-0 text-muted-foreground" aria-hidden />
      </button>
      {anchor && (
        <Popover anchor={anchor} onClose={close} label={label} width={300}>
          <div className="p-3">{children}</div>
        </Popover>
      )}
    </>
  )
}
