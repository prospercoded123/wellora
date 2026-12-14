import { ROUTES } from '@/lib/routes'
import { ArrowRightIcon } from '@phosphor-icons/react'
import Glass from './glass/Glass'
import GlowCard from './glow/GlowCard'
import RaisedButton from './RaisedButton'
import Header from './Header'
import LaptopCall from './LaptopCall'
import PhoneChat from './PhoneChat'
import BrandWaves from './waves/BrandWaves'
import TopicTiles from './TopicTiles'
import ThemedIllustration from './ThemedIllustration'
import heroDark from '@/assets/illustrations/hero-dark.webp'
import heroLight from '@/assets/illustrations/hero.webp'
import practitionerPhoto from '@/assets/photos/practitioner-call.webp'
import videoDark from '@/assets/illustrations/video-session-dark.webp'
import videoLight from '@/assets/illustrations/video-session.webp'
import { findPractitionerHref, SECTIONS } from '@/lib/sections'

export default function Hero() {
  return (
    <section id={SECTIONS.top} className="relative overflow-hidden bg-background px-5 pb-12 pt-5 md:px-10 md:pb-16 md:pt-6">
      {/* Named effect: Sliced waves. Two ribbons of light run above and below the heading. */}
      <div className="pointer-events-none absolute inset-x-0 top-[80px] h-[560px] md:top-[102px] md:h-[600px]" aria-hidden="true">
        <BrandWaves />
      </div>

      <div className="relative mx-auto max-w-[1120px]">
        <Header />

        {/* Heading sits in the gap between the two ribbons */}
        <div className="flex min-h-[560px] flex-col items-center justify-center pt-6 text-center md:min-h-[600px]">
          <h1 className="text-[36px] leading-[1.1] font-normal tracking-tight text-foreground md:text-display">
            Talk to someone qualified.
            <br className="hidden md:block" /> Privately.
          </h1>
          <p className="mt-4 max-w-[30ch] text-[18px] leading-relaxed text-muted-foreground md:max-w-[44ch]">
            Someone who listens, and knows how to help.
          </p>
          {/* New visitors sign up; returning clients and practitioners log in */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <RaisedButton href={ROUTES.signUp} iconEnd={<ArrowRightIcon size={16} aria-hidden="true" />}>
              Sign up
            </RaisedButton>
            <RaisedButton href={ROUTES.logIn} tone="light">
              Log in
            </RaisedButton>
          </div>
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
            <GlowCard surface="glass">
              <Glass tone="clear">
                <div className="flex h-full w-full flex-col items-center gap-6 px-5 pb-8 pt-9 sm:px-4">
                  <div className="text-center">
                    <h2 className="text-[22px] font-normal leading-tight text-foreground md:text-[26px]">Meet your practitioner on video</h2>
                    <p className="mx-auto mt-2 max-w-[42ch] text-[15px] leading-relaxed text-muted-foreground md:text-[16px]">
                      Join from your laptop or phone at the time you booked. Wellora doesn't record sessions.
                    </p>
                  </div>
                  <RaisedButton href={findPractitionerHref()} iconEnd={<ArrowRightIcon size={16} aria-hidden="true" />}>
                    Find a practitioner
                  </RaisedButton>
                  {/* A live session on a laptop, with a small illustration on each side */}
                  <div className="mt-auto grid w-full grid-cols-1 items-end sm:grid-cols-[minmax(0,0.3fr)_minmax(0,5fr)_minmax(0,0.3fr)]">
                    <div className="sm:order-2">
                      <LaptopCall photo={practitionerPhoto} />
                    </div>
                    <ThemedIllustration dark={heroDark} light={heroLight} alt="" className="relative z-[1] hidden sm:order-1 sm:block sm:w-[340%] sm:max-w-none sm:-translate-x-[10%]" width={700} height={326} />
                    <ThemedIllustration dark={videoDark} light={videoLight} alt="" className="relative z-[1] hidden sm:order-3 sm:block sm:w-[340%] sm:max-w-none sm:-translate-x-[61%]" width={700} height={379} />
                  </div>
                </div>
              </Glass>
            </GlowCard>

            {/* Phone card */}
            <GlowCard surface="glass">
              <Glass tone="clear">
                <div className="flex h-full w-full items-center justify-center px-6 py-8">
                  <PhoneChat avatar={practitionerPhoto} />
                </div>
              </Glass>
            </GlowCard>
          </div>
        </div>

        <div className="mt-12">
          <TopicTiles />
        </div>
      </div>
    </section>
  )
}
