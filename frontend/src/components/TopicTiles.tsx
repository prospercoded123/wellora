import { TOPIC_PARAM, TOPICS } from '@/data/preferences'
import { ROUTES } from '@/lib/routes'
import { findPractitionerHref } from '@/lib/sections'

// Question and tiles from docs/design/copy/public/02-hero.md
const topics = TOPICS.filter(t => t.onHome)

/*
 * Desktop and tablet: a grid of tiles.
 * Phones (under 640px): one line that drifts left forever (named effect: Tile drift).
 * The list is drawn twice so the loop is seamless; the copy is hidden from screen readers and Tab.
 */
function TileList({ copy = false }: { copy?: boolean }) {
  return (
    <ul
      aria-hidden={copy || undefined}
      className={[
        'flex shrink-0 gap-3 pr-3 sm:grid sm:grid-cols-3 sm:pr-0 lg:grid-cols-6',
        copy ? 'tile-drift-copy sm:hidden' : '',
      ].join(' ')}
    >
      {topics.map(topic => (
        <li key={topic.id}>
          {/* Each tile opens the guided questions with this answer picked. */}
          <a
            href={`${ROUTES.start}?${TOPIC_PARAM}=${topic.id}`}
            tabIndex={copy ? -1 : undefined}
            data-label={topic.label}
            className="raised-secondary pill-fill flex h-14 items-center justify-center whitespace-nowrap rounded-tile px-5 text-center text-[16px] font-medium sm:px-4"
          >
            {/* The rolling labels are absolute; this hidden copy gives the tile its width. */}
            <span className="invisible">{topic.label}</span>
            <span className="pill-label">{topic.label}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

export default function TopicTiles() {
  return (
    <section aria-labelledby="talk-about" className="relative">
      <h2 id="talk-about" className="text-[24px] font-normal leading-tight text-foreground">
        What would you like to talk about?
      </h2>
      <div className="tile-drift -mx-5 mt-3 py-2 sm:mx-0 sm:mt-5 sm:py-0">
        <div className="tile-drift-track flex w-max sm:block sm:w-auto">
          <TileList />
          <TileList copy />
        </div>
      </div>
      <a
        href={findPractitionerHref()}
        className="mt-5 inline-block font-medium text-foreground underline decoration-foreground/60 underline-offset-4 hover:decoration-foreground"
      >
        Or browse every practitioner
      </a>
    </section>
  )
}
