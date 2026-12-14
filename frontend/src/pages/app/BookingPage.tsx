import { useEffect, useState } from 'react'
import { ArrowLeftIcon } from '@phosphor-icons/react'
import AppShell from '@/components/app/AppShell'
import ChooseTime from '@/components/booking/ChooseTime'
import PayResult, { Paying } from '@/components/booking/PayResult'
import ReviewPay from '@/components/booking/ReviewPay'
import { isUpcoming } from '@/lib/booking'
import { profileHref } from '@/lib/booking-routes'
import { confirmBooking, draftSession } from '@/lib/bookingActions'
import type { Practitioner, ServiceOffer } from '@/lib/directory'
import { PAY_OUTCOMES, startPayment, type PayOutcome } from '@/lib/payment'
import { ONLINE_TEST } from '@/lib/services'
import { useSessions } from '@/lib/sessionStore'
import { HOLD_MINUTES, openSlots } from '@/lib/slots'

// Copy: docs/design/copy/client/04-booking-payment.md

const STEPS = { time: 'time', review: 'review', paying: 'paying', done: 'done' } as const
type Step = (typeof STEPS)[keyof typeof STEPS]
const TITLES: Record<Step, string> = { time: 'Pick a time', review: 'Review your booking', paying: 'Payment', done: 'Booking' }
const HOLD_SECONDS = HOLD_MINUTES * 60

/** A time chosen on the profile arrives as ?at= and skips straight to it. */
const timeFromUrl = (person: Practitioner) => {
  const asked = Date.parse(new URLSearchParams(window.location.search).get('at') ?? '')
  return openSlots(person).flatMap(d => d.times).find(t => t.getTime() === asked) ?? null
}

/** One thing at a time: time, review and consent, then payment and its result. */
export default function BookingPage({ person }: { person: Practitioner }) {
  const sessions = useSessions()
  const [offer, setOffer] = useState<ServiceOffer>(person.services[0])
  const [startsAt, setStartsAt] = useState(() => timeFromUrl(person))
  const [step, setStep] = useState<Step>(STEPS.time)
  const [outcome, setOutcome] = useState<PayOutcome>(PAY_OUTCOMES.success)
  const [holdEnds, setHoldEnds] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [expired, setExpired] = useState(false)
  const [session, setSession] = useState<ReturnType<typeof draftSession> | null>(null)

  const holdLeft = Math.max(0, Math.round((holdEnds - now) / 1000))
  const isTest = offer.type === ONLINE_TEST

  useEffect(() => {
    if (step !== STEPS.review) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [step])

  // The hold ran out while reviewing: back to the times (FR-12).
  useEffect(() => {
    if (step === STEPS.review && holdEnds && now >= holdEnds) {
      setExpired(true)
      setStartsAt(null)
      setStep(STEPS.time)
    }
  }, [step, now, holdEnds])

  const review = () => {
    if (!startsAt) return
    setSession(draftSession(person, offer, startsAt))
    setNow(Date.now())
    setHoldEnds(Date.now() + HOLD_SECONDS * 1000)
    setExpired(false)
    setStep(STEPS.review)
  }

  const pay = async () => {
    if (!session) return
    setStep(STEPS.paying)
    const result = await startPayment()
    if (result === PAY_OUTCOMES.success) confirmBooking(person, offer, session)
    setOutcome(result)
    setStep(STEPS.done)
  }

  const clash = session && sessions.find(s => s.id !== session.id && isUpcoming(s) && s.startsAt < session.endsAt && s.endsAt > session.startsAt)

  return (
    <AppShell>
      <div className="mx-auto max-w-[460px]">
        {step === STEPS.time && (
          <a href={profileHref(person.id)} className="inline-flex items-center gap-1.5 text-small font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon size={14} aria-hidden />
            {person.name}
          </a>
        )}
        {step !== STEPS.done && <h1 className="mt-2 text-[24px] font-normal leading-tight">{TITLES[step]}</h1>}
        {expired && (
          <p role="status" className="mt-3 rounded-input border border-border px-3 py-2 text-small">
            That time is free again. Pick it again if you still want it.
          </p>
        )}

        <div key={step} className="step-swap mt-4 rounded-card bg-card p-5 ring-1 ring-foreground/10">
          {step === STEPS.time && (
            <ChooseTime person={person} offer={offer} onOffer={setOffer} startsAt={startsAt} onPick={setStartsAt} onNext={review} />
          )}
          {step === STEPS.review && session && (
            <ReviewPay session={session} isTest={isTest} holdLeft={holdLeft} clash={clash ?? undefined} onBack={() => setStep(STEPS.time)} onPay={pay} />
          )}
          {step === STEPS.paying && <Paying />}
          {step === STEPS.done && session && (
            <PayResult
              outcome={outcome}
              session={session}
              isTest={isTest}
              holdMinutes={Math.ceil(holdLeft / 60)}
              onRetry={pay}
              onPickAgain={() => {
                setStartsAt(null)
                setStep(STEPS.time)
              }}
            />
          )}
        </div>
      </div>
    </AppShell>
  )
}
