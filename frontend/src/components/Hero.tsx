import { useEffect, useState } from 'react'
import { ArrowRightIcon, SignInIcon } from '@phosphor-icons/react'
import Glass from './glass/Glass'
import Header from './Header'
import PhoneChat from './PhoneChat'
import SlicedWaves from './SlicedWaves'
import TopicTiles from './TopicTiles'
import heroIllustration from '@/assets/illustrations/hero.png'

// SlicedWaves draws to a canvas, so it needs real colour values: read them from the tokens.
function useTokenColours(names: string[]) {
  const [values, setValues] = useState<string[] | null>(null)
  useEffect(() => {
    const css = getComputedStyle(document.documentElement)
    setValues(names.map(n => css.getPropertyValue(n).trim()))
  }, [])
  return values
}

function useIsSmall() {
  const [small, setSmall] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const on = () => setSmall(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return small
}

export default function Hero() {
  const colours = useTokenColours(['--block-sky', '--block-aqua', '--block-lime'])
  const small = useIsSmall()

  return (
    <section id="top" className="relative overflow-hidden bg-ink px-5 pb-12 pt-5 md:px-10 md:pb-16 md:pt-6">
      {/* Named effect: Sliced waves. Two ribbons of light run above and below the heading. */}
      <div className="pointer-events-none absolute inset-x-0 top-[80px] h-[560px] md:top-[102px] md:h-[600px]" aria-hidden="true">
        {colours && (
          <SlicedWaves
            color1={colours[0]}
            color2={colours[1]}
            color3={colours[2]}
            ribbons={2}
            spacing={small ? 18 : 26}
            barWidth={0.5}
            ribbonHeight={small ? 0.16 : 0.2}
            spread={small ? 0.82 : 0.74}
            amplitude={small ? 0.035 : 0.045}
            frequency={0.9}
            speed={0.6}
            perspective={0.45}
            curve={0.5}
            blur={0.6}
            glow={1.3}
            brightness={1.45}
            position={0.5}
            grain={0.06}
            fade={0.35}
            mouseInteraction={!small}
            dpr={small ? 1.25 : undefined}
          />
        )}
      </div>

      <div className="relative mx-auto max-w-[1120px]">
        <Header />

        {/* Heading sits in the gap between the two ribbons */}
        <div className="flex min-h-[560px] flex-col items-center justify-center pt-6 text-center md:min-h-[600px]">
          <h1 className="text-[36px] leading-[1.1] font-normal tracking-tight text-on-ink md:text-display">
            Talk to someone qualified.
            <br className="hidden md:block" /> Privately.
          </h1>
          <p className="mt-4 max-w-[30ch] text-[18px] leading-relaxed text-on-ink-muted md:max-w-[44ch]">
            Every Wellora practitioner is verified. Book, pay and meet on video, all in one place.
          </p>
          {/* Secondary button: returning clients and practitioners */}
          <a
            href="#login"
            className="mt-7 inline-flex h-11 items-center gap-2 rounded-btn border border-on-ink/60 px-5 text-[15px] font-medium text-on-ink transition-colors hover:border-on-ink hover:bg-on-ink/10"
          >
            <SignInIcon size={16} aria-hidden="true" />
            Log in
          </a>
        </div>

        <div className="relative">
          {/* Light behind the glass: soft sky and lime glows, as if spilling from the waves above */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <span className="absolute left-[8%] top-[10%] size-[420px] rounded-full bg-sky opacity-40 blur-[110px]" />
            <span className="absolute bottom-[0%] left-[42%] size-[320px] rounded-full bg-lime opacity-25 blur-[110px]" />
            <span className="absolute right-[2%] top-[25%] size-[300px] rounded-full bg-aqua opacity-35 blur-[100px]" />
          </div>

          <div className="relative grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            {/* Illustration card */}
            <Glass tone="clear">
              <div className="flex h-full w-full flex-col items-center justify-between gap-8 px-6 pb-10 pt-10">
                <a
                  href="#find"
                  className="group inline-flex h-12 items-center gap-2 rounded-btn bg-brand px-6 font-medium text-brand-foreground transition-colors hover:bg-brand-hover"
                >
                  Find a practitioner
                  <ArrowRightIcon size={16} className="transition-transform duration-[180ms] ease-out group-hover:translate-x-1" aria-hidden="true" />
                </a>
                <img
                  src={heroIllustration}
                  alt=""
                  className="my-auto w-full max-w-[640px] self-center"
                  width={1193}
                  height={703}
                />
              </div>
            </Glass>

            {/* Phone card */}
            <Glass tone="clear">
              <div className="flex h-full w-full items-center justify-center px-6 py-8">
                <PhoneChat />
              </div>
            </Glass>
          </div>
        </div>

        <div className="mt-12">
          <TopicTiles />
        </div>
      </div>
    </section>
  )
}
