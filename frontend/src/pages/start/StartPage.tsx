import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeftIcon, ArrowRightIcon } from '@phosphor-icons/react'
import { Checkbox, TextField } from '@/components/auth/fields'
import FormError from '@/components/auth/FormError'
import OutlineButton from '@/components/OutlineButton'
import RaisedButton from '@/components/RaisedButton'
import SplitShell from '@/components/SplitShell'
import ChoiceList from '@/components/start/ChoiceList'
import ProfilePreview from '@/components/start/ProfilePreview'
import Suggestions from '@/components/start/Suggestions'
import ThemedIllustration from '@/components/ThemedIllustration'
import { LANGUAGE_OPTIONS, NO_ANSWERS, SESSION_TIMES, SUPPORT_TYPES, TOPIC_PARAM, TOPICS, type Answers } from '@/data/preferences'
import { PREVIEW_SECTIONS, type PreviewSection } from '@/data/preferences'
import { findPractitionerHref } from '@/lib/sections'
import armchairsDark from '@/assets/illustrations/talking-armchairs-dark.webp'
import armchairsLight from '@/assets/illustrations/talking-armchairs.webp'

/*
 * One question per screen (design.md: One Thing at a Time): progress dots, Back left, Skip and Next right.
 * Copy: docs/design/copy/client/02-preferences.md. Answers live in this page only: nothing is saved yet.
 */

const TITLE_ID = 'start-title'
type Change = (patch: Partial<Answers>) => void
type Question = {
  /** The part of the profile preview this question fills in. */
  section: PreviewSection
  title: string
  note?: string
  body: (answers: Answers, change: Change) => ReactNode
  /** What Skip clears. */
  empty: Partial<Answers>
  error?: (answers: Answers) => string | null
}

const questions: Question[] = [
  {
    section: PREVIEW_SECTIONS.topics,
    title: 'What would you like to talk about?',
    note: "Practitioners can't see your answers.",
    empty: { topics: [] },
    body: (a, change) => <ChoiceList labelledBy={TITLE_ID} options={TOPICS} picked={a.topics} onChange={topics => change({ topics })} />,
  },
  {
    section: PREVIEW_SECTIONS.support,
    title: 'What kind of support?',
    empty: { support: [] },
    body: (a, change) => <ChoiceList labelledBy={TITLE_ID} options={SUPPORT_TYPES} picked={a.support} onChange={support => change({ support })} />,
  },
  {
    section: PREVIEW_SECTIONS.languages,
    title: 'Which languages suit you?',
    empty: { languages: [], onlyMyLanguage: false },
    body: (a, change) => (
      <div className="flex flex-col items-center gap-6">
        <ChoiceList labelledBy={TITLE_ID} options={LANGUAGE_OPTIONS} picked={a.languages} onChange={languages => change({ languages })} />
        <Checkbox checked={a.onlyMyLanguage} onChange={e => change({ onlyMyLanguage: e.target.checked })}>
          Only show practitioners who speak my language
        </Checkbox>
      </div>
    ),
  },
  {
    section: PREVIEW_SECTIONS.times,
    title: 'When suits you?',
    empty: { times: [] },
    body: (a, change) => <ChoiceList labelledBy={TITLE_ID} options={SESSION_TIMES} picked={a.times} onChange={times => change({ times })} />,
  },
  {
    section: PREVIEW_SECTIONS.budget,
    title: "What's your budget per session?",
    empty: { budgetMin: '', budgetMax: '' },
    error: a => (a.budgetMin && a.budgetMax && Number(a.budgetMin) > Number(a.budgetMax) ? 'The lowest amount is more than the highest. Swap or change them.' : null),
    body: (a, change) => (
      <div className="mx-auto grid w-full max-w-[380px] grid-cols-2 gap-3">
        <TextField label="From (₦)" type="number" inputMode="numeric" min={0} step={1} value={a.budgetMin} onChange={e => change({ budgetMin: e.target.value })} />
        <TextField label="To (₦)" type="number" inputMode="numeric" min={0} step={1} value={a.budgetMax} onChange={e => change({ budgetMax: e.target.value })} />
      </div>
    ),
  },
]

const INTRO = -1
const DONE = questions.length

/** A topic tile on the home page arrives with its topic already picked. */
function initialAnswers(): Answers {
  const topic = new URLSearchParams(window.location.search).get(TOPIC_PARAM)
  return TOPICS.some(t => t.id === topic) ? { ...NO_ANSWERS, topics: [topic as string] } : NO_ANSWERS
}

export default function StartPage() {
  const [answers, setAnswers] = useState(initialAnswers)
  const [step, setStep] = useState(() => (answers.topics.length ? 0 : INTRO))
  const [error, setError] = useState<string | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  const question = questions[step]

  // Move focus to the new heading, so a screen reader reads each question.
  useEffect(() => {
    if (moved.current) title.current?.focus()
  }, [step])

  const go = (next: number) => {
    moved.current = true
    setError(null)
    setStep(next)
  }

  const change: Change = patch => {
    setError(null)
    setAnswers(current => ({ ...current, ...patch }))
  }

  const next = (e: FormEvent) => {
    e.preventDefault()
    const problem = question.error?.(answers) ?? null
    if (problem) return setError(problem)
    go(step + 1)
  }

  const skip = () => {
    change(question.empty)
    go(step + 1)
  }

  const heading = (text: string) => (
    <h1 id={TITLE_ID} ref={title} tabIndex={-1} className="text-[20px] font-normal leading-[1.3] text-foreground outline-none md:text-h2">
      {text}
    </h1>
  )

  return (
    <SplitShell panel={<ProfilePreview answers={answers} active={question?.section} />}>
      <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center py-10">
        {question && (
          <div
            role="progressbar"
            aria-label="Question"
            aria-valuemin={1}
            aria-valuemax={questions.length}
            aria-valuenow={step + 1}
            className="mb-10 flex justify-center gap-2"
          >
            {questions.map((q, i) => (
              <span key={q.title} className={`h-2 rounded-full transition-all duration-200 ${i === step ? 'w-6 bg-link' : `w-2 ${i < step ? 'bg-link/60' : 'bg-border'}`}`} />
            ))}
          </div>
        )}

        <div key={step} className="step-swap text-center">
          {step === INTRO && (
            <>
              <ThemedIllustration dark={armchairsDark} light={armchairsLight} alt="" width={700} height={535} className="mx-auto mb-8 h-auto w-full max-w-[280px]" />
              {heading("Let's find someone who fits")}
              <p className="mt-2 text-[15px] text-muted-foreground">Every question can be skipped.</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <RaisedButton onClick={() => go(0)} iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
                  Start
                </RaisedButton>
                <OutlineButton href={findPractitionerHref()}>Skip for now</OutlineButton>
              </div>
            </>
          )}

          {question && (
            <form onSubmit={next} noValidate>
              {heading(question.title)}
              {question.note && <p className="mt-2 text-[15px] text-muted-foreground">{question.note}</p>}
              <div className="mt-8">{question.body(answers, change)}</div>
              <FormError message={error} />
              <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-border pt-6">
                <button type="button" onClick={() => go(step - 1)} className="group inline-flex h-12 items-center gap-2 pr-2 text-[15px] font-medium text-muted-foreground hover:text-foreground">
                  <ArrowLeftIcon size={16} weight="bold" aria-hidden className="transition-transform duration-[180ms] ease-out group-hover:-translate-x-1" />
                  Back
                </button>
                <button type="button" onClick={skip} className="ml-auto h-12 px-4 text-[15px] font-medium text-muted-foreground hover:text-foreground">
                  Skip
                </button>
                <RaisedButton type="submit" className="w-full justify-center sm:w-auto" iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
                  Next
                </RaisedButton>
              </div>
            </form>
          )}

          {step === DONE && (
            <>
              {heading('Your top 3')}
              <div className="mt-8">
                <Suggestions />
              </div>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <OutlineButton onClick={() => go(DONE - 1)}>
                  <ArrowLeftIcon size={16} aria-hidden />
                  Back
                </OutlineButton>
                {/* Goes to the home page row until the practitioners table (/app/find) is built. */}
                <RaisedButton href={findPractitionerHref()} iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
                  See more
                </RaisedButton>
              </div>
            </>
          )}
        </div>
      </main>
    </SplitShell>
  )
}
