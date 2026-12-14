import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react'

export type LinkOrButtonProps =
  | (AnchorHTMLAttributes<HTMLAnchorElement> & { href: string })
  | (ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined })

/** A link when it has an href, otherwise a button. Lets one button style serve links and forms. */
export default function LinkOrButton(props: LinkOrButtonProps) {
  if (props.href !== undefined) return <a {...props} />
  return <button type="button" {...props} />
}
