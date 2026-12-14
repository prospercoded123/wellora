import { findPractitionerHref } from '@/lib/sections'
import { useEffect, useRef, useState, type ComponentType } from 'react'
import { ArrowRightIcon } from '@phosphor-icons/react'
import RaisedButton from '../RaisedButton'
import ScrollStack, { ScrollStackItem, type ScrollStackHandle } from '../scroll-stack/ScrollStack'
import BookScene from './BookScene'
import MeetScene from './MeetScene'
import PickScene from './PickScene'
import PreferencesScene from './PreferencesScene'
import type { SceneProps } from './types'
import { useAutoAdvance } from './useAutoAdvance'
import ThemedIllustration from '../ThemedIllustration'
import illustrationDark from '@/assets/illustrations/how-it-works-dark.webp'
import illustrationLight from '@/assets/illustrations/how-it-works.webp'

// Copy: docs/design/copy/public/03-how-it-works.md

const steps: { title: string; body: string; Scene: ComponentType<SceneProps> }[] = [
  {
    title: 'Tell us what you need',
    body: "Answer a few questions about what's on your mind, your language, your schedule and your budget. Skip any you like.",
    Scene: PreferencesScene,
  },
  {
    title: 'Pick a practitioner',
    body: "Read their profile, see their price, and check they're verified.",
    Scene: PickScene,
  },
  {
    title: 'Book and pay',
    body: "Choose a time in your timezone. You'll see the total and the refund rules before you pay.",
    Scene: BookScene,
  },
  {
    title: 'Meet on video',
    body: 'Join from your phone or laptop, right here on Wellora. You can message your practitioner between sessions.',
    Scene: MeetScene,
  },
]

const STACK_TOP = '14%'
const number = (i: number) => String(i + 1).padStart(2, '0')

/*
 * Desktop: the left column pins (heading, illustration, the step on top, the button) while the
 * demo cards on the right stack as the page scrolls (Stack scroll). Each card acts its step out
 * with the Demo hand while it's on top; when it finishes, the next card glides in (Step advance). Phones: heading first, each card carries its own step text.
 * Reduced motion: no pinning, every card shows its step text and a finished screen.
 */
export default function HowItWorks() {
  const [active, setActive] = useState(0)
  const activeRef = useRef(active)
  const sectionRef = useRef<HTMLElement>(null)
  const stackRef = useRef<ScrollStackHandle>(null)
  const advanceFrom = useAutoAdvance(steps.length, stackRef, sectionRef, activeRef)
  const step = steps[active]

  useEffect(() => {
    activeRef.current = active
  }, [active])
  const cta = (
    <RaisedButton href={findPractitionerHref()} iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
      Find a practitioner
    </RaisedButton>
  )

  return (
    <section ref={sectionRef} id="how-it-works" aria-labelledby="how-it-works-title" className="overflow-x-clip bg-background px-5 py-16 md:px-10 md:py-24">
      <div className="mx-auto max-w-[1180px] lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <div className="lg:sticky lg:top-[14vh] lg:self-start">
          <p className="text-small font-medium uppercase tracking-[0.12em] text-muted-foreground">How it works</p>
          <h2 id="how-it-works-title" className="mt-3 max-w-[460px] text-[30px] font-normal leading-[1.15] text-foreground md:text-[40px]">
            From first visit to first session
          </h2>
          <ThemedIllustration
            dark={illustrationDark}
            light={illustrationLight}
            alt=""
            width={700}
            height={425}
            loading="lazy"
            className="mt-8 hidden w-full max-w-[300px] lg:block"
          />

          {/* The step on top of the stack. Screen readers get each step from its card instead. */}
          <div aria-hidden="true" className="mt-8 hidden gap-5 lg:flex lg:motion-reduce:hidden">
            <div className="flex flex-col gap-1.5 pt-1">
              {steps.map((s, i) => (
                <span
                  key={s.title}
                  className={`w-1 flex-1 rounded-full transition-colors duration-300 ${i <= active ? 'bg-mock-accent' : 'bg-border'}`}
                />
              ))}
            </div>
            <div key={active} className="step-swap min-h-[160px] max-w-[440px]">
              <p className="text-small font-medium text-link">
                Step {active + 1} of {steps.length}
              </p>
              <h3 className="mt-1 text-h3 font-normal text-foreground">{step.title}</h3>
              <p className="mt-2 text-body text-muted-foreground">{step.body}</p>
            </div>
          </div>

          <div className="mt-8 hidden lg:block">{cta}</div>
        </div>

        <ScrollStack
          ref={stackRef}
          className="mt-10 lg:mt-0"
          itemDistance={160}
          itemStackDistance={20}
          stackPosition={STACK_TOP}
          itemScale={0.04}
          baseScale={0.88}
          dimAmount={0.35}
          holdDistance={160}
          onActiveChange={setActive}
        >
          {steps.map(({ title, body, Scene }, i) => (
            <ScrollStackItem
              key={title}
              itemClassName="rounded-card bg-card p-3 shadow-[0_-12px_40px_-16px_var(--stack-shadow),0_24px_48px_-24px_var(--stack-shadow)] ring-1 ring-foreground/10 md:p-4"
            >
              <div className="px-1 pb-3 pt-1 lg:sr-only lg:motion-reduce:not-sr-only">
                <h3 className="flex items-baseline gap-2.5 text-h3 font-normal text-foreground">
                  <span className="text-small font-medium text-link">{number(i)}</span>
                  {title}
                </h3>
                <p className="mt-1 text-[15px] leading-normal text-muted-foreground">{body}</p>
              </div>
              <Scene active={active === i} onDone={() => advanceFrom(i)} className="h-[340px] md:h-[400px]" />
            </ScrollStackItem>
          ))}
        </ScrollStack>

        <div className="mt-10 lg:hidden">{cta}</div>
      </div>
    </section>
  )
}
