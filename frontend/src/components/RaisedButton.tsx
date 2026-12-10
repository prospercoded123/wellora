import type { AnchorHTMLAttributes, ReactNode } from 'react'

/*
 * RaisedButton: quiet skeuomorphic blue pill (faint rim, soft top-lit gradient, small shadow).
 * Made for the ink hero, where a flat brand fill has no visible edge.
 * The look lives in `.raised-btn` (index.css).
 */

type RaisedButtonProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  icon?: ReactNode
  children: ReactNode
}

export default function RaisedButton({ icon, children, className = '', ...rest }: RaisedButtonProps) {
  return (
    <a
      {...rest}
      className={`raised-btn inline-flex h-12 items-center gap-2 px-6 text-[15px] font-medium ${className}`}
    >
      {icon}
      {children}
    </a>
  )
}
