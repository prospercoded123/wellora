import { useState, type FormEvent } from 'react'
import { ArrowLeftIcon, PaperPlaneRightIcon } from '@phosphor-icons/react'
import AuthShell from '@/components/auth/AuthShell'
import { PasswordField, TextField } from '@/components/auth/fields'
import FormError from '@/components/auth/FormError'
import SubmitButton from '@/components/auth/SubmitButton'
import RaisedButton from '@/components/RaisedButton'
import { sendResetLink, setNewPassword } from '@/lib/auth'
import { ROUTES } from '@/lib/routes'
import { textLink } from '@/lib/styles'
import { useAuthAction } from '@/lib/useAuthAction'

// Copy: docs/design/copy/client/01-account.md

/** The query key Firebase puts on a password reset link. With it, this page sets the new password. */
const RESET_CODE_PARAM = 'oobCode'

function BackToLogIn() {
  return (
    <p className="mt-6 text-center text-[15px]">
      <a href={ROUTES.logIn} className={`${textLink} inline-flex items-center gap-1.5`}>
        <ArrowLeftIcon size={14} weight="bold" aria-hidden />
        Back to log in
      </a>
    </p>
  )
}

function RequestLink() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const { error, busy, run } = useAuthAction()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(() => sendResetLink(email), () => setSent(true))
  }

  return (
    <AuthShell
      title={sent ? 'Check your email' : 'Reset your password'}
      lead={sent ? `If ${email} has an account, a link is on its way.` : "Enter your email and we'll send you a link. It works once and expires in 1 hour."}
    >
      {!sent && (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <TextField label="Email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
          <SubmitButton busy={busy} icon={<PaperPlaneRightIcon size={16} weight="bold" aria-hidden />}>
            Send reset link
          </SubmitButton>
        </form>
      )}
      <FormError message={error} />
      <BackToLogIn />
    </AuthShell>
  )
}

function NewPassword({ code }: { code: string }) {
  const [done, setDone] = useState(false)
  const { error, busy, run } = useAuthAction()

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const password = String(new FormData(e.currentTarget).get('password'))
    run(() => setNewPassword(code, password), () => setDone(true))
  }

  if (done)
    return (
      <AuthShell title="Password changed" lead="Your password is changed. We've logged you out everywhere else, so log in again.">
        <RaisedButton href={ROUTES.logIn} className="w-full justify-center">
          Log in
        </RaisedButton>
      </AuthShell>
    )

  return (
    <AuthShell title="Choose a new password">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <PasswordField label="New password" name="password" autoComplete="new-password" required />
        <SubmitButton busy={busy}>Save password</SubmitButton>
      </form>
      <FormError message={error} />
      <BackToLogIn />
    </AuthShell>
  )
}

export default function ResetPasswordPage() {
  const code = new URLSearchParams(window.location.search).get(RESET_CODE_PARAM)
  return code ? <NewPassword code={code} /> : <RequestLink />
}
