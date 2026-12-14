import { useState, type FormEvent } from 'react'
import AuthShell from '@/components/auth/AuthShell'
import { PasswordField, TextField } from '@/components/auth/fields'
import FormError from '@/components/auth/FormError'
import SocialButtons from '@/components/auth/SocialButtons'
import SubmitButton from '@/components/auth/SubmitButton'
import { continueWith, logIn } from '@/lib/auth'
import { ROUTES } from '@/lib/routes'
import { textLink } from '@/lib/styles'
import { useAuthAction } from '@/lib/useAuthAction'

// Copy: docs/design/copy/client/01-account.md
export default function LogInPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { error, busy, run } = useAuthAction()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(() => logIn(email, password))
  }

  return (
    <AuthShell title="Welcome back">
      <SocialButtons disabled={busy} onPick={provider => run(() => continueWith(provider))} />
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextField label="Email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
        <PasswordField label="Password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
        <a href={ROUTES.resetPassword} className={`${textLink} self-end text-small`}>
          Forgot your password?
        </a>
        <SubmitButton busy={busy}>Log in</SubmitButton>
      </form>
      <FormError message={error} />
      <p className="mt-6 text-center text-[15px] text-muted-foreground">
        New to Wellora?{' '}
        <a href={ROUTES.signUp} className={textLink}>
          Create an account
        </a>
      </p>
    </AuthShell>
  )
}
