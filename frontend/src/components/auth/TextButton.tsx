import type { ButtonHTMLAttributes } from 'react'
import { textLink } from '@/lib/styles'

/** A quiet action inside an auth form. */
export default function TextButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={textLink} {...props} />
}
