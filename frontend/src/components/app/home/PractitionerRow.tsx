import { SealCheckIcon } from '@phosphor-icons/react'
import RowDashes from '../../row/RowDashes'
import { useRowPosition } from '../../row/useRowPosition'
import { bookByName } from '@/lib/booking-routes'
import { samplePractitioners } from '@/data/samplePractitioners'

const suggested = samplePractitioners.slice(0, 3)

/**
 * Suggested practitioners as small cards in one line, moving like the home page row: it snaps card
 * by card with no scrollbar and dashes show the place.
 */
export default function PractitionerRow() {
  const { rowRef, index, stops, scrollToCard } = useRowPosition(suggested.length)

  return (
    <>
      <ul ref={rowRef} className="flex snap-x snap-mandatory gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {suggested.map(person => (
          <li key={person.name} className="flex w-[160px] shrink-0 snap-start flex-col items-center rounded-tile border border-border bg-card p-3 text-center lg:w-[180px]">
            <img src={person.photo} alt="" className="size-14 rounded-full object-cover object-top" />
            <p className="mt-2 whitespace-nowrap text-caption font-medium">
              {person.name}
              <SealCheckIcon size={12} weight="fill" className="ml-1 inline align-[-2px] text-positive" aria-label="Verified" />
            </p>
            <p className="whitespace-nowrap text-[10px] text-muted-foreground">{person.profession}</p>
            <a href={bookByName(person.name)} aria-label={`Book ${person.name}`} className="tile-action mt-3 flex h-8 w-full items-center justify-center rounded-input text-caption font-medium">
              Book
            </a>
          </li>
        ))}
      </ul>

      {/* Only when there is something to scroll to; "See more" above the row opens the rest */}
      {stops > 1 && (
        <div className="mt-1">
          <RowDashes labels={suggested.map(p => p.name)} stops={stops} index={index} onPick={scrollToCard} />
        </div>
      )}
    </>
  )
}
