import type { ReactNode } from 'react'
import ThemedIllustration from '../ThemedIllustration'

export type Art = { dark: string; light: string; width: number; height: number }

type PageHeroProps = {
  title: string
  lead: string
  /** Buttons under the lead. */
  children?: ReactNode
  art?: Art
}

/** Page title block: words on the left, an optional illustration on the right (desktop) or above (phones). */
export default function PageHero({ title, lead, children, art }: PageHeroProps) {
  return (
    <section aria-labelledby="page-title" className="px-5 pb-12 pt-14 md:px-10 md:pb-16 md:pt-20">
      <div className={`mx-auto max-w-[1120px] ${art ? 'grid items-center gap-10 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]' : ''}`}>
        {art && (
          <ThemedIllustration
            dark={art.dark}
            light={art.light}
            width={art.width}
            height={art.height}
            alt=""
            className="mx-auto h-auto w-full max-w-[260px] md:order-last md:max-w-[420px]"
          />
        )}
        <div className="max-w-[640px]">
          <h1 id="page-title" className="text-[36px] font-normal leading-[1.1] text-foreground md:text-display">
            {title}
          </h1>
          <p className="mt-4 max-w-[52ch] text-[18px] leading-relaxed text-muted-foreground">{lead}</p>
          {children && <div className="mt-8 flex flex-wrap items-center gap-3">{children}</div>}
        </div>
      </div>
    </section>
  )
}
