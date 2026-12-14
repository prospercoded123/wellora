import type { AnchorHTMLAttributes } from 'react'

/** The quiet second action beside a RaisedButton. */
export default function OutlineButton({ className = '', children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...rest}
      className={`inline-flex h-12 items-center gap-2 rounded-btn border border-border px-5 text-[15px] font-medium text-foreground transition-colors duration-200 hover:border-on-ink-muted ${className}`}
    >
      {children}
    </a>
  )
}
