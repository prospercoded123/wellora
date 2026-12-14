import { ArrowRightIcon, SealCheckIcon } from '@phosphor-icons/react'
import { samplePractitioners } from '@/data/samplePractitioners'

// TODO: demo only. The backend will rank practitioners from the answers; these are three made-up sample people.
const suggested = samplePractitioners.slice(0, 3)

// TODO: booking isn't built yet. It will live at /app/find/:id/book (docs/design/app-pages.md).
const BOOK_HREF = '#book'

/**
 * The top three practitioners, on the last start screen and the dashboard. Rows ease in one after another.
 * `grid` puts them side by side on wide screens.
 */
export default function Suggestions({ grid = false }: { grid?: boolean }) {
  return (
    <ol className={`flex flex-col gap-3 text-left ${grid ? 'xl:grid xl:grid-cols-3' : ''}`}>
      {suggested.map((person, i) => (
        <li
          key={person.name}
          className={`settle-in flex items-center gap-3 rounded-tile border border-border bg-muted p-3 ${grid ? 'xl:flex-wrap' : ''}`}
          style={{ animationDelay: `${i * 120}ms` }}
        >
          <img src={person.photo} alt="" className="size-12 shrink-0 sm:size-16 rounded-input object-cover object-top" />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-medium sm:text-[17px] text-foreground">
              {person.name}
              <SealCheckIcon size={16} weight="fill" className="ml-1.5 inline align-[-2px] text-positive" aria-label="Verified" />
            </p>
            <p className="text-small text-muted-foreground">{person.profession}</p>
            <p className="text-small text-muted-foreground">{person.languages.join(', ')}</p>
          </div>
          <a
            href={BOOK_HREF}
            aria-label={`Book now, ${person.name}`}
            className={`tile-action flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-input px-3 text-[13px] font-medium sm:px-3.5 ${grid ? 'xl:w-full' : ''}`}
          >
            Book now
            <ArrowRightIcon size={14} weight="bold" aria-hidden />
          </a>
        </li>
      ))}
    </ol>
  )
}
