import { useState } from 'react'
import { Combobox, ComboboxButton, ComboboxInput, ComboboxOption, ComboboxOptions, Field, Label } from '@headlessui/react'
import { CaretDownIcon, CheckIcon, XIcon } from '@phosphor-icons/react'

type SearchSelectProps = {
  label: string
  options: { id: string; label: string }[]
  picked: string[]
  onChange: (picked: string[]) => void
  placeholder: string
}

/**
 * Pick several from a long list: type to narrow it, and each pick shows as a chip that can be removed.
 * Built on Headless UI's Combobox, which handles the keyboard and screen readers.
 */
export default function SearchSelect({ label, options, picked, onChange, placeholder }: SearchSelectProps) {
  const [query, setQuery] = useState('')
  const shown = options.filter(o => o.label.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <Field>
      <Label className="mb-2 block text-small font-medium">{label}</Label>
      {picked.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {options
            .filter(o => picked.includes(o.id))
            .map(o => (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => onChange(picked.filter(id => id !== o.id))}
                  aria-label={`Remove ${o.label}`}
                  className="flex items-center gap-1.5 rounded-btn bg-brand px-3 py-1 text-small font-medium text-brand-foreground"
                >
                  {o.label}
                  <XIcon size={12} weight="bold" aria-hidden />
                </button>
              </li>
            ))}
        </ul>
      )}
      <Combobox multiple immediate value={picked} onChange={onChange} onClose={() => setQuery('')}>
        <div className="relative">
          <ComboboxInput
            onChange={e => setQuery(e.target.value)}
            displayValue={() => query}
            placeholder={placeholder}
            className="h-11 w-full rounded-input border border-border bg-muted pl-3 pr-10 text-[15px] text-foreground placeholder:text-subtle focus:border-link"
          />
          <ComboboxButton aria-label={`Show ${label} options`} className="absolute right-1 top-1 grid size-9 place-items-center rounded-btn text-muted-foreground">
            <CaretDownIcon size={16} aria-hidden />
          </ComboboxButton>
          <ComboboxOptions className="absolute z-10 mt-1 max-h-52 w-full overflow-y-auto rounded-input border border-border bg-card p-1 shadow-[0_8px_32px_var(--device-shadow)] empty:hidden">
            {shown.map(o => (
              <ComboboxOption key={o.id} value={o.id} className="group flex cursor-pointer items-center justify-between gap-3 rounded-[8px] px-3 py-2 text-[15px] data-[focus]:bg-foreground/[0.08]">
                {o.label}
                <CheckIcon size={16} weight="bold" className="invisible shrink-0 text-link group-data-[selected]:visible" aria-hidden />
              </ComboboxOption>
            ))}
            {!shown.length && <p className="px-3 py-2 text-small text-muted-foreground">Nothing matches “{query}”.</p>}
          </ComboboxOptions>
        </div>
      </Combobox>
    </Field>
  )
}
