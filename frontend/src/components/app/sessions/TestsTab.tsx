import { useState } from 'react'
import { ArrowLeftIcon, ArrowRightIcon, DownloadSimpleIcon } from '@phosphor-icons/react'
import Dialog from '../Dialog'
import OutlineButton from '../../OutlineButton'
import RaisedButton from '../../RaisedButton'
import { CLIENT } from '@/data/sampleDashboard'
import { ANSWERS, type OnlineTest } from '@/data/sampleTests'
import { dayKey, longDay } from '@/lib/dates'
import { downloadText } from '@/lib/download'
import { saveAnswers, submitTest, TEST_STATUS, useTests } from '@/lib/testStore'

// Copy: docs/design/copy/client/07-tests.md

/** One question per screen. Every answer saves, so closing keeps your place (FR-36). */
function TakeTest({ test, onClose }: { test: OnlineTest; onClose: () => void }) {
  const [step, setStep] = useState(() => Math.min(test.answers.length, test.questions.length - 1))
  const done = test.status !== TEST_STATUS.open
  const picked = test.answers[step]
  const last = step === test.questions.length - 1

  const pick = (answer: number) => saveAnswers(test.id, Object.assign([...test.answers], { [step]: answer }))

  return (
    <Dialog title={done ? 'Thank you' : test.name} onClose={onClose} className="max-w-[520px]">
      {done ? (
        <div className="px-6 pb-6">
          <p className="mt-2 text-[15px]">{test.psychologist} will go through your answers with you. We'll let you know when it's time.</p>
          <RaisedButton onClick={onClose} className="mt-5 w-full justify-center">
            Done
          </RaisedButton>
        </div>
      ) : (
        <div className="px-6 pb-6">
          <p className="mt-1 text-caption text-muted-foreground">
            Question {step + 1} of {test.questions.length}
          </p>
          <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-foreground/10">
            <span className="block h-full rounded-full bg-link transition-[width] duration-300" style={{ width: `${((step + 1) / test.questions.length) * 100}%` }} />
          </div>
          <fieldset key={step} className="step-swap mt-5">
            <legend className="text-[17px]">{test.questions[step]}</legend>
            <div className="mt-3 flex flex-col gap-2">
              {ANSWERS.map((answer, i) => (
                <button
                  key={answer}
                  type="button"
                  aria-pressed={picked === i}
                  onClick={() => pick(i)}
                  className={`rounded-input border px-4 py-2.5 text-left text-[15px] ${picked === i ? 'raised border-transparent text-brand-foreground' : 'border-border hover:border-foreground/40'}`}
                >
                  {answer}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="mt-4 text-caption text-muted-foreground">Your answers save as you go.</p>
          <div className="mt-4 flex items-center justify-between gap-3">
            <OutlineButton onClick={() => (step ? setStep(step - 1) : onClose())}>
              <ArrowLeftIcon size={16} aria-hidden />
              {step ? 'Back' : 'Finish later'}
            </OutlineButton>
            <RaisedButton
              disabled={picked === undefined}
              onClick={() => (last ? submitTest(test.id) : setStep(step + 1))}
              className="disabled:opacity-50"
              iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}
            >
              {last ? 'Send answers' : 'Next'}
            </RaisedButton>
          </div>
        </div>
      )}
    </Dialog>
  )
}

/** The certificate names no test and no result (FR-39). */
const certificate = (test: OnlineTest) =>
  downloadText(`wellora-certificate-${test.id}.txt`, [
    'Wellora certificate of completion',
    '',
    `Name: ${CLIENT.firstName}`,
    'Completed: psychological assessment',
    `Date: ${longDay(dayKey(new Date()))}`,
    `Psychologist: ${test.psychologist}`,
    `Certificate ID: WL-C-${test.id.toUpperCase()}`,
  ])

export default function TestsTab() {
  const tests = useTests()
  const [openId, setOpenId] = useState<string | null>(null)
  const open = tests.find(t => t.id === openId)

  const status = (test: OnlineTest) => {
    if (test.status === TEST_STATUS.submitted) return `Waiting for ${test.psychologist} to go through it with you`
    if (test.status === TEST_STATUS.reviewed) return 'Your certificate is ready'
    return test.answers.length ? `${test.answers.length} of ${test.questions.length} answered` : `About ${test.minutes} minutes`
  }

  return (
    <>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {tests.map(test => (
          <li key={test.id} className="flex flex-col rounded-card bg-card p-4 ring-1 ring-foreground/10">
            <h3 className="text-[17px] font-medium">{test.name}</h3>
            <p className="text-small text-muted-foreground">With {test.psychologist}</p>
            <p className="mt-2 text-small">{test.purpose}</p>
            <p className="mt-2 text-caption font-medium text-muted-foreground">{status(test)}</p>
            <div className="mt-auto pt-3">
              {test.status === TEST_STATUS.open && (
                <RaisedButton onClick={() => setOpenId(test.id)} className="!h-10" iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
                  {test.answers.length ? 'Continue' : 'Start'}
                </RaisedButton>
              )}
              {test.status === TEST_STATUS.reviewed && (
                <OutlineButton onClick={() => certificate(test)} className="!h-10">
                  <DownloadSimpleIcon size={16} aria-hidden />
                  Download certificate
                </OutlineButton>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-caption text-muted-foreground">Your psychologist scores your answers and goes through them with you.</p>
      {open && <TakeTest test={open} onClose={() => setOpenId(null)} />}
    </>
  )
}
