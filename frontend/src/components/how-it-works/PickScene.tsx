import { CaretLeftIcon, CertificateIcon, CheckIcon, ClockIcon, TranslateIcon, WalletIcon } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import DemoScene from '../demo/DemoScene'
import { useDemo } from '../demo/useDemo'
import type { SceneProps } from './types'
import { samplePractitioners } from '@/data/samplePractitioners'
import { naira } from '@/lib/format'
import { jitter } from '@/lib/motion'

/*
 * Step 2, Pick a practitioner. The visitor scrolls their matches, lingers on one, opens another,
 * checks the verified badge and the price, then taps Book a session.
 */

const filters = ['Overthinking', 'English', 'Weekday evenings']
const chosen = samplePractitioners[1]
const looked = samplePractitioners[0]

const facts: { icon: Icon; text: string; cursor?: string }[] = [
  { icon: CertificateIcon, text: 'Licence checked on NAMMS, 2 December 2026', cursor: 'licence' },
  { icon: TranslateIcon, text: `Speaks ${chosen.languages.join(' and ')}` },
  { icon: WalletIcon, text: `${naira(chosen.fee)} per 50-minute session`, cursor: 'fee' },
  { icon: ClockIcon, text: 'Next free: Thursday, 4:00 pm WAT' },
]

type State = {
  scroll: number // list scroll, px
  hover: string | null // row under the hand
  open: boolean // profile panel
  reading: string | null // fact under the hand
  pressed: boolean // Book a session held down
}

const start: State = { scroll: 0, hover: null, open: false, reading: null, pressed: false }
const end: State = { ...start, open: true }

function VerifiedTick({ size = 12 }: { size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-accent text-white" style={{ width: size, height: size }}>
      <CheckIcon size={size * 0.66} weight="bold" />
    </span>
  )
}

export default function PickScene({ active, className, onDone }: SceneProps) {
  const demo = useDemo(active, start, end, async ({ set, wait, signal, cursor }) => {
    await wait(600)
    await cursor.to('list', signal)
    set({ scroll: 56 })
    await wait(jitter(700, 900))
    set({ scroll: 0 })
    await wait(500)
    await cursor.to(`row-${looked.name}`, signal)
    set({ hover: looked.name })
    await wait(jitter(800, 1000)) // thinks about it
    await cursor.to(`row-${chosen.name}`, signal)
    set({ hover: chosen.name })
    await wait(jitter(200, 350))
    await cursor.press(signal)
    set({ open: true, hover: null })
    await wait(1000)
    for (const target of ['licence', 'fee']) {
      await cursor.to(target, signal)
      set({ reading: target })
      await wait(jitter(900, 1200))
    }
    set({ reading: null })
    await cursor.click('book', signal)
    set({ pressed: true })
    await wait(160)
    set({ pressed: false })
  }, onDone)
  const { state } = demo

  return (
    <DemoScene
      demo={demo}
      screen="Your matches"
      label={`Example: a list of verified practitioners with their prices. You open ${chosen.name}'s profile, check their licence and fee, then tap Book a session.`}
      className={className}
    >
      <div className="relative h-full overflow-hidden">
        {/* Matches */}
        <div className="flex h-full flex-col">
          <div className="flex shrink-0 flex-wrap items-center gap-1.5 px-4 pt-3">
            {filters.map(f => (
              <span key={f} className="rounded-btn bg-brand/25 px-2.5 py-1 text-[11px] font-medium text-mock-text ring-1 ring-brand/60">
                {f}
              </span>
            ))}
          </div>
          <p className="shrink-0 px-4 pb-2 pt-2.5 text-[11.5px] text-mock-muted">
            {samplePractitioners.length} verified practitioners
          </p>
          <div data-cursor="list" className="min-h-0 flex-1 overflow-hidden">
            <ul className="transition-transform duration-700 ease-out" style={{ transform: `translateY(${-state.scroll}px)` }}>
              {samplePractitioners.map(p => (
                <li
                  key={p.name}
                  data-cursor={`row-${p.name}`}
                  className={`flex items-center gap-3 border-t border-mock-text/[0.07] px-4 py-2.5 transition-colors duration-200 ${
                    state.hover === p.name ? 'bg-mock-text/[0.07]' : ''
                  }`}
                >
                  <img src={p.photo} alt="" className="size-10 shrink-0 rounded-full object-cover object-[50%_20%]" />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="flex items-center gap-1.5 text-[13px] font-medium text-mock-text">
                      <span className="truncate">{p.name}</span>
                      <VerifiedTick />
                    </span>
                    <span className="mt-0.5 block truncate text-[11.5px] text-mock-muted">
                      {p.profession} · {p.languages.join(', ')}
                    </span>
                  </span>
                  <span className="shrink-0 text-right leading-tight">
                    <span className="block text-[12.5px] font-medium text-mock-text">{naira(p.fee)}</span>
                    <span className="text-[10.5px] text-mock-muted">per session</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Profile, slides in over the list */}
        <div
          className={`absolute inset-0 flex flex-col bg-mock-surface px-4 pb-4 pt-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            state.open ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <span className="flex items-center gap-1 text-[11.5px] text-mock-accent">
            <CaretLeftIcon size={13} />
            Matches
          </span>
          <div className="mt-3 flex items-center gap-3">
            <img src={chosen.photo} alt="" className="size-14 shrink-0 rounded-[16px] object-cover object-[50%_20%]" />
            <div className="min-w-0 leading-tight">
              <div className="text-[16px] font-medium text-mock-text">{chosen.name}</div>
              <div className="mt-0.5 text-[12px] text-mock-muted">{chosen.profession}</div>
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-btn bg-accent/20 px-2 py-0.5 text-[11px] font-medium text-mock-positive">
                <VerifiedTick size={11} />
                Verified
              </span>
            </div>
          </div>

          <ul className="mt-3 flex min-h-0 flex-col gap-0.5">
            {facts.map(({ icon: FactIcon, text, cursor }) => (
              <li
                key={text}
                data-cursor={cursor}
                className={`flex items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-[12px] text-mock-text transition-colors duration-200 ${
                  cursor && state.reading === cursor ? 'bg-mock-text/[0.08]' : ''
                }`}
              >
                <FactIcon size={15} className="shrink-0 text-mock-positive" />
                {text}
              </li>
            ))}
          </ul>

          <span
            data-cursor="book"
            className={`raised mt-auto grid h-10 place-items-center rounded-btn text-[13px] font-medium text-brand-foreground transition-[filter] duration-100 ${
              state.pressed ? 'brightness-90' : ''
            }`}
          >
            Book a session
          </span>
        </div>
      </div>
    </DemoScene>
  )
}
