import { MoonIcon, SunIcon } from '@phosphor-icons/react'
import { THEMES, useTheme } from '@/lib/theme'

/** Switches between dark and light. `onLight` for surfaces that stay white in both themes (the quick bar). */
export default function ThemeToggle({ onLight = false }: { onLight?: boolean }) {
  const { theme, toggle } = useTheme()
  const dark = theme === THEMES.dark
  const Icon = dark ? SunIcon : MoonIcon
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`grid size-9 shrink-0 place-items-center rounded-btn transition-colors ${onLight ? 'text-ink hover:bg-ink/5' : 'text-foreground hover:bg-foreground/10'}`}
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  )
}
