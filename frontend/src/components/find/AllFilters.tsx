import Dialog from '../app/Dialog'
import OutlineButton from '../OutlineButton'
import RaisedButton from '../RaisedButton'
import FilterChips, { toggled } from './FilterChips'
import RangeSlider from './RangeSlider'
import SearchSelect from './SearchSelect'
import StarRating from '../app/sessions/StarRating'
import {
  AVAILABILITY_CHOICES,
  DAY_CHOICES,
  formatFee,
  formatHour,
  LANGUAGE_CHOICES,
  PROFESSION_CHOICES,
  SERVICE_CHOICES,
  SORT_CHOICES,
  SPECIALTY_CHOICES,
} from './options'
import { FEE_RANGE, FEE_STEP, HOUR_RANGE, NO_FILTERS, type Filters } from '@/lib/directory'

type AllFiltersProps = {
  filters: Filters
  onChange: (patch: Partial<Filters>) => void
  /** How many practitioners pass, shown on the close button as the reader tunes. */
  count: number
  onClose: () => void
}

/** Every filter in one dialog. Changes apply as they're picked. */
export default function AllFilters({ filters, onChange, count, onClose }: AllFiltersProps) {
  return (
    <Dialog title="All filters" onClose={onClose} className="max-w-[620px]">
      <div className="h-[60dvh] space-y-5 overflow-y-auto px-6 py-4">
        <FilterChips label="Sort by" options={SORT_CHOICES} picked={[filters.sort]} onPick={sort => onChange({ sort })} />
        <SearchSelect label="Support" options={SERVICE_CHOICES} picked={filters.services} onChange={services => onChange({ services })} placeholder="Any support" />
        <SearchSelect label="Profession" options={PROFESSION_CHOICES} picked={filters.professions} onChange={professions => onChange({ professions })} placeholder="Any profession" />
        <SearchSelect label="Helps with" options={SPECIALTY_CHOICES} picked={filters.specialties} onChange={specialties => onChange({ specialties })} placeholder="Search, such as sleep" />
        <SearchSelect label="Languages" options={LANGUAGE_CHOICES} picked={filters.languages} onChange={languages => onChange({ languages })} placeholder="Any language" />
        <FilterChips label="Available" options={AVAILABILITY_CHOICES} picked={[filters.availability]} onPick={availability => onChange({ availability })} />
        <FilterChips label="Days that suit you" options={DAY_CHOICES} picked={filters.days} onPick={id => onChange({ days: toggled(filters.days, id) })} />
        <RangeSlider label="Start time" min={HOUR_RANGE[0]} max={HOUR_RANGE[1]} step={1} value={filters.hours} onChange={hours => onChange({ hours })} format={formatHour} />
        <RangeSlider label="Fee per session" min={FEE_RANGE[0]} max={FEE_RANGE[1]} step={FEE_STEP} value={filters.fee} onChange={fee => onChange({ fee })} format={formatFee} />
        <fieldset>
          <legend className="text-small font-medium">Rating, at least</legend>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            {/* Picking the same star again clears it */}
            <StarRating value={filters.minRating} onChange={stars => onChange({ minRating: stars === filters.minRating ? 0 : stars })} />
            <span className="text-small text-muted-foreground">{filters.minRating ? `${filters.minRating} ${filters.minRating === 1 ? 'star' : 'stars'} and up` : 'Any rating'}</span>
          </div>
        </fieldset>
      </div>
      <div className="flex justify-between gap-3 border-t border-border px-6 py-4">
        <OutlineButton onClick={() => onChange({ ...NO_FILTERS, query: filters.query })}>Clear all</OutlineButton>
        <RaisedButton onClick={onClose}>
          Show {count} {count === 1 ? 'practitioner' : 'practitioners'}
        </RaisedButton>
      </div>
    </Dialog>
  )
}
