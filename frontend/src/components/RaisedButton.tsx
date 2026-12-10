import type { AnchorHTMLAttributes, ReactNode } from 'react'

/*
 * RaisedButton: the blue action button (quiet skeuomorphic pill: soft top-lit gradient,
 * thin top highlight, small shadow). The look lives in `.raised` and `.raised-btn` (index.css).
 * `iconEnd` sits after the label and slides right 4px on hover (Arrow slide).
 */

type RaisedButtonProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  icon?: ReactNode
  iconEnd?: ReactNode
  children: ReactNode
}

export default function RaisedButton({ icon, iconEnd, children, className = '', ...rest }: RaisedButtonProps) {
  return (
    <a
      {...rest}
      className={`raised raised-btn group inline-flex h-12 items-center gap-2 px-6 text-[15px] font-medium ${className}`}
    >
      {icon}
      {children}
      {iconEnd && (
        <span className="transition-transform duration-[180ms] ease-out group-hover:translate-x-1">{iconEnd}</span>
      )}
    </a>
  )
}
