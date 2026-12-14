import { useEffect, useRef, useState } from 'react'
import { ArrowRightIcon, IdentificationCardIcon } from '@phosphor-icons/react'
import ProfileCard from './profile/ProfileCard'
import RaisedButton from './RaisedButton'
import { useTheme } from '@/lib/theme'
import { samplePractitioners } from '@/data/samplePractitioners'
import { SECTIONS } from '@/lib/sections'

// Copy: docs/design/copy/public/14-meet-practitioners.md

const DIRECTORY_HREF = '#find'

// Tracks which card sits at the left edge of the row, and whether the row can scroll further.
function useRowPosition(count: number) {
  const rowRef = useRef<HTMLUListElement>(null)
  const [index, setIndex] = useState(0)
  const [atEnd, setAtEnd] = useState(false)
  const [stops, setStops] = useState(count)

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const update = () => {
      const card = row.firstElementChild as HTMLElement | null
      const step = card ? card.offsetWidth + parseFloat(getComputedStyle(row).columnGap) : row.clientWidth
      const last = Math.round((row.scrollWidth - row.clientWidth) / step)
      setStops(Math.min(count, last + 1))
      setIndex(Math.min(last, Math.round(row.scrollLeft / step)))
      setAtEnd(row.scrollLeft + row.clientWidth >= row.scrollWidth - 4)
    }
    update()
    row.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      row.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [count])

  const scrollToCard = (i: number) => {
    const card = rowRef.current?.children[i] as HTMLElement | undefined
    card?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'start',
    })
  }

  return { rowRef, index, atEnd, stops, scrollToCard }
}

export default function MeetPractitioners() {
  const { theme } = useTheme()
  const { rowRef, index, atEnd, stops, scrollToCard } = useRowPosition(samplePractitioners.length)
  const arrow = <ArrowRightIcon size={16} weight="bold" aria-hidden />
  const verifiedIcon = <IdentificationCardIcon size={19} className="text-positive" aria-hidden />

  // One dash per scroll stop; the current one is long. Top right on desktop, under the row on phones.
  const dashes = (
    <div className="flex items-center gap-1">
      {samplePractitioners.slice(0, stops).map((p, i) => (
        <button
          key={p.name}
          type="button"
          onClick={() => scrollToCard(i)}
          aria-label={`Show ${p.name}`}
          aria-current={i === index}
          className="group py-3"
        >
          <span
            className={`block h-1 rounded-btn transition-all duration-300 ease-out ${
              i === index ? 'w-8 bg-foreground' : 'w-4 bg-border group-hover:bg-on-ink-muted'
            }`}
          />
        </button>
      ))}
    </div>
  )

  return (
    <section
      id={SECTIONS.practitioners}
      aria-labelledby="practitioners-title"
      className="overflow-x-clip bg-background px-5 py-16 md:px-10 md:py-24"
    >
      <div className="mx-auto max-w-[1180px]">
        <div className="flex items-end justify-between gap-6">
          <div className="max-w-[620px]">
            <h2 id="practitioners-title" className="text-[30px] font-normal leading-[1.15] text-foreground md:text-[40px]">
              Meet some of our practitioners
            </h2>
            <p className="mt-3 text-body text-muted-foreground">Every one of them is verified.</p>
          </div>
          <div className="hidden shrink-0 md:block">{dashes}</div>
        </div>

        <ul
          ref={rowRef}
          className="-mx-5 mt-10 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:mt-12 md:scroll-px-0 md:gap-6 md:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {samplePractitioners.map(p => (
            <li
              key={p.name}
              className="w-[70%] shrink-0 snap-start sm:w-[calc((100%-40px)/2.25)] lg:w-[calc((100%-72px)/3.35)]"
            >
              <ProfileCard
                avatarUrl={p.photo}
                name={p.name}
                title={p.profession}
                tags={p.languages}
                tagsLabel="Languages"
                theme={theme}
                status="Verified"
                statusIcon={verifiedIcon}
                contactText="View profile"
                contactHref={DIRECTORY_HREF}
                contactIcon={arrow}
                holo={0.35}
                glare={0.35}
                radius={16}
              />
            </li>
          ))}
        </ul>

        {/* Controls under the row: dashes left on phones, More right */}
        <div className="mt-8 flex items-center justify-between gap-6 md:justify-end">
          <div className="md:hidden">{dashes}</div>

          {/* More steps the row on; at the end it becomes See all and opens the directory */}
          {atEnd ? (
            <RaisedButton tone="light" href={DIRECTORY_HREF} iconEnd={arrow} className="h-11 px-5">
              See all
            </RaisedButton>
          ) : (
            <button
              type="button"
              onClick={() => scrollToCard(index + 1)}
              className="raised-secondary raised-btn group inline-flex h-11 items-center gap-2 px-5 text-[15px] font-medium"
            >
              More
              <span className="transition-transform duration-[180ms] ease-out group-hover:translate-x-1">{arrow}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
