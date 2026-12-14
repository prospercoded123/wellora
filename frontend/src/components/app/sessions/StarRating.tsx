import { useState } from 'react'
import { StarIcon } from '@phosphor-icons/react'

/** Ratings run from 1 to this many stars (PRD FR-57). */
export const MAX_STARS = 5

const STARS = Array.from({ length: MAX_STARS }, (_, i) => i + 1)
const SPARKS = Array.from({ length: 8 }, (_, i) => i * 45)

/** Five stars in a line. Picking one fills up to it and throws sparks from it (effect: Star spark). */
export default function StarRating({ value, onChange }: { value: number; onChange: (stars: number) => void }) {
  // Counts clicks, so the sparks replay even on the same star.
  const [burst, setBurst] = useState(0)

  return (
    <div role="group" aria-label="Rating" className="flex justify-center gap-1">
      {STARS.map(star => {
        const filled = star <= value
        return (
          <button
            key={star}
            type="button"
            aria-pressed={value === star}
            aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
            onClick={() => {
              onChange(star)
              setBurst(burst + 1)
            }}
            className={`relative grid size-12 place-items-center rounded-full transition-transform duration-150 hover:scale-110 ${filled ? 'text-star' : 'text-subtle'}`}
          >
            <StarIcon key={value === star ? burst : 0} size={34} weight={filled ? 'fill' : 'regular'} className={value === star && burst ? 'star-pop' : ''} aria-hidden />
            {value === star && burst > 0 && (
              <span key={`sparks-${burst}`} aria-hidden className="pointer-events-none absolute inset-0">
                {SPARKS.map(angle => (
                  <span key={angle} className="star-spark" style={{ ['--angle' as string]: `${angle}deg` }} />
                ))}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
