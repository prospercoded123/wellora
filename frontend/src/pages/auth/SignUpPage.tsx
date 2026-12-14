import { useState, type FormEvent } from 'react'
import AuthShell from '@/components/auth/AuthShell'
import { Checkbox, PasswordField, SelectField, TextField } from '@/components/auth/fields'
import FormError from '@/components/auth/FormError'
import SocialButtons from '@/components/auth/SocialButtons'
import SubmitButton from '@/components/auth/SubmitButton'
import TextButton from '@/components/auth/TextButton'
import { continueWith, resendVerification, signUp } from '@/lib/auth'
import { LANGUAGES } from '@/lib/languages'
import { ROUTES } from '@/lib/routes'
import { textLink } from '@/lib/styles'
import { useAuthAction } from '@/lib/useAuthAction'

// Copy: docs/design/copy/client/01-account.md
const STEPS = { email: 'email', details: 'details', sent: 'sent' } as const
type Step = (typeof STEPS)[keyof typeof STEPS]

export default function SignUpPage() {
  const [step, setStep] = useState<Step>(STEPS.email)
  const [email, setEmail] = useState('')
  const [resent, setResent] = useState(false)
  const { error, busy, run } = useAuthAction()

  const toDetails = (e: FormEvent) => {
    e.preventDefault()
    setStep(STEPS.details)
  }

  const create = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    run(
      () =>
        signUp({
          email,
          name: String(form.get('name')),
          password: String(form.get('password')),
          preferredLanguage: String(form.get('language')),
          ageConfirmed: form.has('age'),
        }),
      () => setStep(STEPS.sent),
    )
  }

  if (step === STEPS.sent)
    return (
      <AuthShell title="Check your email" lead={`We sent a link to ${email}. Open it to confirm your account. You need to do this before you can book.`}>
        <p className="flex justify-center gap-6 text-[15px]">
          <TextButton disabled={busy} onClick={() => run(() => resendVerification(email), () => setResent(true))}>
            Resend link
          </TextButton>
          <TextButton onClick={() => setStep(STEPS.email)}>Change email</TextButton>
        </p>
        {resent && <p className="mt-4 text-center text-small text-muted-foreground">Sent again. It can take a few minutes.</p>}
        <FormError message={error} />
      </AuthShell>
    )

  return (
    <AuthShell title="Create your Wellora account" lead="It takes a minute. You choose what to share and when.">
      {step === STEPS.email ? (
        <>
          <SocialButtons disabled={busy} onPick={provider => run(() => continueWith(provider))} />
          <form onSubmit={toDetails} className="flex flex-col gap-4">
            <TextField label="Email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
            <SubmitButton busy={false}>Continue</SubmitButton>
          </form>
        </>
      ) : (
        <form onSubmit={create} className="flex flex-col gap-4">
          <p className="text-small text-muted-foreground">
            Signing up as <span className="font-medium text-foreground">{email}</span>. <TextButton onClick={() => setStep(STEPS.email)}>Change</TextButton>
          </p>
          <TextField label="Your name" name="name" autoComplete="name" required minLength={2} maxLength={100} autoFocus />
          <PasswordField label="Password" name="password" autoComplete="new-password" required />
          <SelectField label="Preferred session language" name="language" options={LANGUAGES} />
          <Checkbox name="age" required>
            I confirm I'm 18 or older.
          </Checkbox>
          <Checkbox name="terms" required>
            I've read the{' '}
            <a href={ROUTES.privacy} target="_blank" className={textLink}>
              privacy policy
            </a>{' '}
            and{' '}
            <a href={ROUTES.terms} target="_blank" className={textLink}>
              terms
            </a>
            .
          </Checkbox>
          <SubmitButton busy={busy}>Create account</SubmitButton>
        </form>
      )}
      <FormError message={error} />
      <p className="mt-6 text-center text-[15px] text-muted-foreground">
        Already have an account?{' '}
        <a href={ROUTES.logIn} className={textLink}>
          Log in
        </a>
      </p>
    </AuthShell>
  )
}
