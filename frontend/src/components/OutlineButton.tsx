import LinkOrButton, { type LinkOrButtonProps } from './LinkOrButton'

/** The quiet second action beside a RaisedButton. */
export default function OutlineButton({ className = '', ...rest }: LinkOrButtonProps) {
  return (
    <LinkOrButton
      {...(rest as LinkOrButtonProps)}
      className={`inline-flex h-12 items-center gap-2 rounded-btn border border-border px-5 text-[15px] font-medium text-foreground transition-colors duration-200 hover:border-foreground/50 ${className}`}
    />
  )
}
