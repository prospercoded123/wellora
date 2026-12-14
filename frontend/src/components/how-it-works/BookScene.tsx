import { CheckIcon, CircleNotchIcon, GlobeHemisphereEastIcon, LockSimpleIcon } from '@phosphor-icons/react'
import DemoScene from '../demo/DemoScene'
import { useDemo } from '../demo/useDemo'
import type { SceneProps } from './types'
import { samplePractitioners } from '@/data/samplePractitioners'
import { naira } from '@/lib/format'
import { jitter } from '@/lib/motion'

/*
 * Step 3, Book and pay. The visitor looks at Tuesday, picks Thursday, wavers on 6:30 pm, takes
 * 4:00 pm, reads the total and the refund rule, pays, and sees the booking confirmed.
 * Amounts are invented for the demo (owner, 2026-12-11).
 */

const practitioner = samplePractitioners[1]
const SERVICE_FEE = 500
const total = practitioner.fee + SERVICE_FEE

const days = [
  { key: 'mon', name: 'Mon', date: 14, open: true },
  { key: 'tue', name: 'Tue', date: 15, open: true },
  { key: 'wed', name: 'Wed', date: 16, open: false },
  { key: 'thu', name: 'Thu', date: 17, open: true },
  { key: 'fri', name: 'Fri', date: 18, open: true },
]
const times = [
  { key: '10', label: '10:00 am', open: true },
  { key: '1', label: '1:00 pm', open: false },
  { key: '4', label: '4:00 pm', open: true },
  { key: '630', label: '6:30 pm', open: true },
]

type Pay = 'idle' | 'pressed' | 'paying' | 'done'

type State = {
  hoverDay: string | null
  day: string | null
  hoverTime: string | null
  time: string | null
  summary: boolean // bottom sheet with the total
  reading: boolean // total under the hand
  pay: Pay
}

const start: State = { hoverDay: null, day: null, hoverTime: null, time: null, summary: false, reading: false, pay: 'idle' }
const end: State = { ...start, day: 'thu', time: '4', summary: true, pay: 'done' }

export default function BookScene({ active, className, onDone }: SceneProps) {
  const demo = useDemo(active, start, end, async ({ set, wait, signal, cursor }) => {
    await wait(600)
    await cursor.to('day-tue', signal)
    set({ hoverDay: 'tue' })
    await wait(jitter(500, 700))
    await cursor.click('day-thu', signal)
    set({ hoverDay: null, day: 'thu' })
    await wait(jitter(700, 900)) // times arrive, reads them
    await cursor.to('time-630', signal)
    set({ hoverTime: '630' })
    await wait(jitter(600, 800))
    await cursor.click('time-4', signal)
    set({ hoverTime: null, time: '4' })
    await wait(350)
    set({ summary: true })
    await wait(800)
    await cursor.to('total', signal)
    set({ reading: true })
    await wait(jitter(1200, 1500))
    set({ reading: false })
    await cursor.click('pay', signal)
    set({ pay: 'pressed' })
    await wait(140)
    set({ pay: 'paying' })
    await wait(1400)
    set({ pay: 'done' })
    cursor.hide()
  }, onDone)
  const { state } = demo

  return (
    <DemoScene
      demo={demo}
      screen="Book a session"
      label={`Example: you pick Thursday at 4:00 pm WAT, see the total of ${naira(total)} and the refund rule, pay, and the session is booked.`}
      className={className}
    >
      <div className="relative h-full overflow-hidden px-4 pt-3">
        {/* Who */}
        <div className="flex items-center gap-2.5">
          <img src={practitioner.photo} alt="" className="size-8 rounded-full object-cover object-[50%_20%]" />
          <div className="leading-tight">
            <div className="text-[12.5px] font-medium text-mock-text">Video session with {practitioner.name}</div>
            <div className="text-[11px] text-mock-muted">50 minutes · December 2026</div>
          </div>
        </div>

        {/* Days */}
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {days.map(d => (
            <span
              key={d.key}
              data-cursor={`day-${d.key}`}
              className={[
                'flex flex-col items-center rounded-[12px] py-1.5 leading-tight ring-1 transition-colors duration-150',
                state.day === d.key
                  ? 'bg-brand text-brand-foreground ring-brand'
                  : state.hoverDay === d.key
                    ? 'bg-mock-text/[0.1] text-mock-text ring-mock-text/25'
                    : d.open
                      ? 'bg-mock-text/[0.04] text-mock-text ring-mock-text/10'
                      : 'text-mock-muted/50 ring-mock-text/5',
              ].join(' ')}
            >
              <span className="text-[10.5px]">{d.name}</span>
              <span className="text-[15px] font-medium">{d.date}</span>
            </span>
          ))}
        </div>

        {/* Times */}
        <div className="mt-3 flex items-center gap-1 text-[11px] text-mock-muted">
          <GlobeHemisphereEastIcon size={13} />
          Times in your timezone (WAT, Lagos)
        </div>
        {state.day && (
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {times.map((t, n) => (
              <span
                key={t.key}
                data-cursor={`time-${t.key}`}
                className={[
                  'pop-in rounded-btn py-1.5 text-center text-[12px] font-medium ring-1 transition-colors duration-150',
                  state.time === t.key
                    ? 'bg-brand text-brand-foreground ring-brand'
                    : state.hoverTime === t.key
                      ? 'bg-mock-text/[0.1] text-mock-text ring-mock-text/25'
                      : t.open
                        ? 'text-mock-text ring-mock-text/15'
                        : 'text-mock-muted/50 line-through ring-mock-text/5',
                ].join(' ')}
                style={{ animationDelay: `${n * 60}ms` }}
              >
                {t.label}
              </span>
            ))}
          </div>
        )}

        {/* Summary sheet */}
        <div
          className={`absolute inset-x-0 bottom-0 rounded-t-[18px] bg-mock-card px-4 pb-4 pt-3 shadow-[0_-12px_30px_rgba(0,0,0,0.4)] ring-1 ring-mock-text/10 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            state.summary ? 'translate-y-0' : 'translate-y-full'
          }`}
        >
          {state.pay === 'done' ? (
            <div className="pop-in flex flex-col items-center py-3 text-center">
              <span className="grid size-10 place-items-center rounded-full bg-accent text-white">
                <CheckIcon size={20} weight="bold" />
              </span>
              <div className="mt-2 text-[15px] font-medium text-mock-text">You're booked</div>
              <div className="mt-0.5 text-[12px] text-mock-muted">Thursday 17 December, 4:00 pm WAT</div>
              <div className="mt-0.5 text-[12px] text-mock-muted">We've sent the details to your email.</div>
            </div>
          ) : (
            <>
              <span className="mx-auto mb-2.5 block h-1 w-9 rounded-full bg-mock-text/20" />
              <div className="text-[12px] text-mock-muted">Thursday 17 December, 4:00 pm WAT</div>
              <div
                data-cursor="total"
                className={`-mx-2 mt-2 rounded-[10px] px-2 py-1 transition-colors duration-200 ${state.reading ? 'bg-mock-text/[0.08]' : ''}`}
              >
                <div className="flex justify-between text-[12px] text-mock-muted">
                  <span>Session</span>
                  <span>{naira(practitioner.fee)}</span>
                </div>
                <div className="flex justify-between text-[12px] text-mock-muted">
                  <span>Service fee</span>
                  <span>{naira(SERVICE_FEE)}</span>
                </div>
                <div className="mt-1 flex justify-between border-t border-mock-text/10 pt-1 text-[13px] font-medium text-mock-text">
                  <span>Total</span>
                  <span>{naira(total)}</span>
                </div>
              </div>
              <p className="mt-1.5 text-[11px] text-mock-muted">Full refund if you cancel at least 24 hours before.</p>
              <span
                data-cursor="pay"
                className={`raised mt-2.5 flex h-10 items-center justify-center gap-1.5 rounded-btn text-[13px] font-medium text-brand-foreground transition-[filter] duration-100 ${
                  state.pay === 'pressed' ? 'brightness-90' : ''
                }`}
              >
                {state.pay === 'paying' ? (
                  <>
                    <CircleNotchIcon size={15} className="animate-spin" />
                    Paying
                  </>
                ) : (
                  <>
                    <LockSimpleIcon size={14} />
                    Pay {naira(total)}
                  </>
                )}
              </span>
            </>
          )}
        </div>
      </div>
    </DemoScene>
  )
}
