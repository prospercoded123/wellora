import type { ReactNode } from 'react'
import { ArrowRightIcon, CircleNotchIcon } from '@phosphor-icons/react'
import RaisedButton from '../RaisedButton'

/** The form's main action, full width. The spinner takes the icon's place while it works. */
export default function SubmitButton({ busy, icon, children }: { busy: boolean; icon?: ReactNode; children: ReactNode }) {
  return (
    <RaisedButton
      type="submit"
      disabled={busy}
      className="w-full justify-center disabled:opacity-70"
      iconEnd={
        busy ? <CircleNotchIcon size={16} weight="bold" aria-hidden className="animate-spin" /> : (icon ?? <ArrowRightIcon size={16} weight="bold" aria-hidden />)
      }
    >
      {children}
    </RaisedButton>
  )
}
