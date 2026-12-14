import { ArrowRightIcon } from '@phosphor-icons/react'
import RaisedButton from './RaisedButton'
import BrandWaves from './waves/BrandWaves'
import ThemedIllustration from './ThemedIllustration'
import darkIllustration from '@/assets/illustrations/closing-welcome-dark.webp'
import lightIllustration from '@/assets/illustrations/closing-welcome.webp'
import { findPractitionerHref } from '@/lib/sections'
import { THEMES, useTheme } from '@/lib/theme'

// Copy: docs/design/copy/public/10-final-cta.md

/*
 * Closing block: a bookend to the hero. The same sliced waves, colours reversed (lime leads).
 * Layers: the welcome illustration at the back, its edges faded out with an oval mask; the waves
 * over it, so the ribbons pass in front and only the centre of the figure reads clearly; the words
 * and button on top. Desktop: words left, illustration right. Phones: no illustration, words only.
 */
export default function ClosingCta() {
  const { theme } = useTheme()
  const dark = theme === THEMES.dark

  return (
    <section id="get-started" aria-labelledby="closing-title" className="relative isolate overflow-hidden bg-background px-5 md:px-10">
      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
        <BrandWaves reverse />
      </div>

      <div className="relative mx-auto flex min-h-[420px] max-w-[1120px] flex-col items-center justify-center gap-8 py-16 text-center md:min-h-[640px] md:flex-row-reverse md:justify-between md:gap-12 md:text-left">
        <ThemedIllustration
          dark={darkIllustration}
          light={lightIllustration}
          alt=""
          width={640}
          height={678}
          loading="lazy"
          className={`relative z-0 hidden w-[200px] md:block md:w-[380px] lg:w-[440px] ${dark ? '[mask-image:radial-gradient(closest-side,#000_45%,transparent_100%)]' : ''}`}
        />
        <div className="relative z-20 flex flex-col items-center md:items-start">
          <h2 id="closing-title" className="text-[36px] font-normal leading-[1.1] tracking-tight text-foreground md:text-display">
            Ready when you are
          </h2>
          <p className="mt-4 text-[18px] leading-relaxed text-muted-foreground md:text-[20px]">No need to carry it alone.</p>
          <RaisedButton href={findPractitionerHref()} className="mt-8" iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
            Find a practitioner
          </RaisedButton>
        </div>
      </div>
    </section>
  )
}
