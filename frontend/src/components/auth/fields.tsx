import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { CaretDownIcon, EyeIcon, EyeSlashIcon } from '@phosphor-icons/react'

const control =
  'h-12 w-full rounded-input border border-border bg-muted px-4 text-[16px] text-foreground placeholder:text-subtle focus:border-link'

function Labelled({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-small font-medium text-foreground">
        {label}
      </label>
      {children}
    </div>
  )
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string }

export function TextField({ label, ...input }: TextFieldProps) {
  const id = useId()
  return (
    <Labelled label={label} id={id}>
      <input id={id} className={control} {...input} />
    </Labelled>
  )
}

export function PasswordField({ label, ...input }: TextFieldProps) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeSlashIcon : EyeIcon
  return (
    <Labelled label={label} id={id}>
      <div className="relative">
        <input id={id} className={`${control} pr-12`} {...input} type={visible ? 'text' : 'password'} />
        <button
          type="button"
          onClick={() => setVisible(v => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-1.5 top-1.5 grid size-9 place-items-center rounded-btn text-muted-foreground hover:text-foreground"
        >
          <Icon size={18} aria-hidden />
        </button>
      </div>
    </Labelled>
  )
}

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: readonly string[] }

export function SelectField({ label, options, ...select }: SelectFieldProps) {
  const id = useId()
  return (
    <Labelled label={label} id={id}>
      <div className="relative">
        <select id={id} className={`${control} appearance-none pr-10`} {...select}>
          {options.map(option => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <CaretDownIcon size={16} aria-hidden className="pointer-events-none absolute right-4 top-4 text-muted-foreground" />
      </div>
    </Labelled>
  )
}

/** A consent or choice. Unticked unless the caller says otherwise. */
export function Checkbox({ children, ...input }: InputHTMLAttributes<HTMLInputElement> & { children: ReactNode }) {
  return (
    <label className="flex items-start gap-3 text-[15px] leading-relaxed text-muted-foreground">
      <input type="checkbox" className="mt-1 size-[18px] shrink-0 accent-brand" {...input} />
      <span>{children}</span>
    </label>
  )
}
