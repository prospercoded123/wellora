import { CheckIcon } from '@phosphor-icons/react'
import type { Option } from '@/data/preferences'

type ChoiceListProps = { options: Option[]; picked: string[]; onChange: (picked: string[]) => void; labelledBy: string }

/** Pick any number. An exclusive option replaces the others, and any other pick removes it. */
export default function ChoiceList({ options, picked, onChange, labelledBy }: ChoiceListProps) {
  const toggle = (option: Option) => {
    if (picked.includes(option.id)) return onChange(picked.filter(id => id !== option.id))
    if (option.exclusive) return onChange([option.id])
    const exclusive = options.filter(o => o.exclusive).map(o => o.id)
    onChange([...picked.filter(id => !exclusive.includes(id)), option.id])
  }

  return (
    <div role="group" aria-labelledby={labelledBy} className="flex flex-wrap justify-center gap-3">
      {options.map(option => {
        const on = picked.includes(option.id)
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(option)}
            className={`inline-flex min-h-12 items-center gap-2 rounded-tile border px-5 text-[16px] font-medium transition-colors duration-150 ${
              on ? 'raised border-transparent text-brand-foreground' : 'border-border bg-muted text-foreground hover:border-foreground/40'
            }`}
          >
            {on && <CheckIcon size={16} weight="bold" aria-hidden />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
