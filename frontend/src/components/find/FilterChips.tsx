type Option<T> = { id: T; label: string }

type FilterChipsProps<T> = {
  label: string
  options: Option<T>[]
  /** The picked ids; a single-choice group holds one. */
  picked: T[]
  onPick: (id: T) => void
  /** Hide the label where the surrounding control already names the group. */
  hideLabel?: boolean
}

/** A group of choices as pills, used by the filter menus and the All filters dialog. */
export default function FilterChips<T extends string | number>({ label, options, picked, onPick, hideLabel = false }: FilterChipsProps<T>) {
  return (
    <fieldset>
      <legend className={hideLabel ? 'sr-only' : 'mb-2 text-small font-medium'}>{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(option => {
          const on = picked.includes(option.id)
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(option.id)}
              className={`rounded-btn px-3 py-1.5 text-small font-medium ring-1 transition-colors duration-150 ${
                on ? 'bg-brand text-brand-foreground ring-brand' : 'bg-foreground/[0.04] text-foreground ring-foreground/10 hover:ring-foreground/30'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Adds the id if it's missing, removes it if it's there. */
export const toggled = <T,>(list: T[], id: T) => (list.includes(id) ? list.filter(x => x !== id) : [...list, id])
