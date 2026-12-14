import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import { MagnifyingGlassIcon, SlidersHorizontalIcon, StarFourIcon } from '@phosphor-icons/react'
import FilterChips, { toggled } from './FilterChips'
import FilterMenu from './FilterMenu'
import PractitionerCard from './PractitionerCard'
import { AVAILABILITY_CHOICES, formatFee, labelsOf, LANGUAGE_CHOICES, SERVICE_CHOICES, SPECIALTY_CHOICES } from './options'
import AskDialog from '../app/AskDialog'
import EmptyArt from '../app/EmptyArt'
import OutlineButton from '../OutlineButton'
import RaisedButton from '../RaisedButton'
import { ASSISTANT } from '@/data/appNav'
import { directory } from '@/data/directory'
import { naira } from '@/lib/format'
import { AVAILABILITY, AVAILABILITY_LABELS, FEE_BANDS, NO_FILTERS, searchPractitioners, SORTS, type Filters, type Practitioner } from '@/lib/directory'

// Copy: docs/design/copy/client/03-directory-profile.md

// Loaded when first opened: it brings the searchable selects with it (keeps the first load small, NFR-1).
const AllFilters = lazy(() => import('./AllFilters'))

const PAGE = 6

const sameRange = (a: number[], b: number[]) => a[0] === b[0] && a[1] === b[1]

/** What the search box matches: name, profession, what they help with and the languages they speak. */
const words = (p: Practitioner) => [p.name, p.profession, ...labelsOf(SPECIALTY_CHOICES, p.specialties), ...labelsOf(LANGUAGE_CHOICES, p.languages)].join(' ')

const summary = (labels: string[]) => (labels.length > 1 ? `${labels[0]} +${labels.length - 1}` : (labels[0] ?? null))

/**
 * The whole directory: search with Ask Ora, four main filters and All filters, then the cards.
 * It has no page frame, so the dashboard and the public page both use it. `title` is the page's h1.
 */
export default function FindPractitioners({ title }: { title: string }) {
  const [filters, setFilters] = useState(NO_FILTERS)
  const [allOpen, setAllOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  const [shown, setShown] = useState(PAGE)

  const change = useCallback((patch: Partial<Filters>) => {
    setFilters(current => ({ ...current, ...patch }))
    setShown(PAGE)
  }, [])
  // The ready-made range in use, if the slider hasn't set its own.
  const band = FEE_BANDS.find(b => sameRange(b.range, filters.fee))
  const results = useMemo(() => searchPractitioners(directory, filters, words), [filters])

  // Filters only the dialog holds, counted on its button.
  const extra = [filters.professions.length, filters.specialties.length, filters.days.length, !sameRange(filters.hours, NO_FILTERS.hours), filters.minRating, filters.sort !== SORTS.match].filter(Boolean).length
  const filtered = JSON.stringify({ ...filters, sort: SORTS.match }) !== JSON.stringify(NO_FILTERS)

  return (
    <>
      <h1 className="text-[24px] font-normal leading-tight">{title}</h1>

      {/* Tab from the box lands on Ask Ora: it's the next thing in the page */}
      <div role="search" className="mt-3 flex h-14 items-center gap-2 rounded-btn border border-border bg-card pl-4 pr-1.5 focus-within:border-link">
        <MagnifyingGlassIcon size={20} className="shrink-0 text-muted-foreground" aria-hidden />
        <input
          type="search"
          value={filters.query}
          onChange={e => change({ query: e.target.value })}
          aria-label="Search practitioners"
          placeholder="Name or topic"
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-subtle"
        />
        <RaisedButton onClick={() => setAsking(true)} className="!h-11 shrink-0 !gap-1.5 !px-4" icon={<StarFourIcon size={16} weight="fill" aria-hidden />}>
          Ask {ASSISTANT}
        </RaisedButton>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
        <FilterMenu label="Support" value={summary(labelsOf(SERVICE_CHOICES, filters.services))}>
          <FilterChips label="Support" hideLabel options={SERVICE_CHOICES} picked={filters.services} onPick={id => change({ services: toggled(filters.services, id) })} />
        </FilterMenu>
        <FilterMenu label="Language" value={summary(labelsOf(LANGUAGE_CHOICES, filters.languages))}>
          <FilterChips label="Language" hideLabel options={LANGUAGE_CHOICES} picked={filters.languages} onPick={id => change({ languages: toggled(filters.languages, id) })} />
        </FilterMenu>
        <FilterMenu label="Available" value={filters.availability === AVAILABILITY.any ? null : AVAILABILITY_LABELS[filters.availability]}>
          <FilterChips label="Available" hideLabel options={AVAILABILITY_CHOICES} picked={[filters.availability]} onPick={availability => change({ availability })} />
        </FilterMenu>
        <FilterMenu label="Fee" value={sameRange(filters.fee, NO_FILTERS.fee) ? null : (band?.label ?? `${naira(filters.fee[0])} - ${formatFee(filters.fee[1])}`)}>
          <FilterChips label="Fee per session" hideLabel options={FEE_BANDS} picked={band ? [band.id] : []} onPick={id => change({ fee: FEE_BANDS.find(b => b.id === id)!.range })} />
        </FilterMenu>
        <button
          type="button"
          onClick={() => setAllOpen(true)}
          aria-haspopup="dialog"
          className={`col-span-2 flex h-11 items-center justify-center gap-2 rounded-input border bg-card px-4 text-small font-medium md:col-span-1 ${extra ? 'border-link' : 'border-border hover:border-foreground/40'}`}
        >
          <SlidersHorizontalIcon size={16} aria-hidden />
          More filters
          {extra > 0 && <span className="grid size-5 place-items-center rounded-full bg-brand text-caption text-brand-foreground">{extra}</span>}
        </button>
      </div>

      <div className="mt-6 flex items-center gap-2">
        <h2 className="text-h3 font-normal">{filtered ? 'Results' : 'Best for you'}</h2>
        <span aria-live="polite" className="rounded-btn bg-foreground/[0.08] px-2.5 text-caption font-medium">
          {results.length}
        </span>
        {filtered && (
          <button type="button" onClick={() => change({ ...NO_FILTERS, sort: filters.sort })} className="ml-auto text-small font-medium text-link hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {results.length ? (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.slice(0, shown).map((person, i) => (
            <li key={person.id} className="settle-in" style={{ animationDelay: `${(i % PAGE) * 60}ms` }}>
              <PractitionerCard person={person} tags={labelsOf(SPECIALTY_CHOICES, person.specialties).slice(0, 2)} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center py-10 text-center">
          <EmptyArt className="max-w-[160px]" />
          <p className="mt-4 text-small text-muted-foreground">No one matches all of that. Try removing a filter.</p>
        </div>
      )}

      {results.length > shown && (
        <div className="mt-4 flex justify-center">
          <OutlineButton onClick={() => setShown(shown + PAGE)}>Show more</OutlineButton>
        </div>
      )}

      {allOpen && (
        <Suspense>
          <AllFilters filters={filters} onChange={change} count={results.length} onClose={() => setAllOpen(false)} />
        </Suspense>
      )}
      {asking && <AskDialog onClose={() => setAsking(false)} />}
    </>
  )
}
