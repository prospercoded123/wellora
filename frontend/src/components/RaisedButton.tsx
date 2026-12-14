import type { ReactNode } from 'react'
import LinkOrButton, { type LinkOrButtonProps } from './LinkOrButton'

/*
 * RaisedButton: quiet skeuomorphic pill (soft top-lit gradient, thin top highlight, small shadow).
 * tone "blue" is the main action; "light" is the other path beside it (white on dark pages, ink on light).
 * The look lives in `.raised`, `.raised-secondary` and `.raised-btn` (index.css).
 * `iconEnd` sits after the label and slides right 4px on hover (Arrow slide).
 */

type Tone = 'blue' | 'light'

const tones: Record<Tone, string> = {
  blue: 'raised text-brand-foreground',
  light: 'raised-secondary',
}

type RaisedButtonProps = LinkOrButtonProps & {
  tone?: Tone
  icon?: ReactNode
  iconEnd?: ReactNode
  children: ReactNode
}

export default function RaisedButton({ tone = 'blue', icon, iconEnd, children, className = '', ...rest }: RaisedButtonProps) {
  return (
    <LinkOrButton
      {...(rest as LinkOrButtonProps)}
      className={`${tones[tone]} raised-btn group inline-flex h-12 items-center gap-2 px-6 text-[15px] font-medium ${className}`}
    >
      {icon}
      {children}
      {iconEnd && (
        <span className="transition-transform duration-[180ms] ease-out group-hover:translate-x-1">{iconEnd}</span>
      )}
    </LinkOrButton>
  )
}
