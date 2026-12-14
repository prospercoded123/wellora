import Dialog from '../app/Dialog'
import OutlineButton from '../OutlineButton'
import RaisedButton from '../RaisedButton'
import FilterChips, { toggled } from './FilterChips'
import {
  AVAILABILITY_CHOICES,
  LANGUAGE_CHOICES,
  PROFESSION_CHOICES,
  RATING_CHOICES,
  SERVICE_CHOICES,
  SORT_CHOICES,
  SPECIALTY_CHOICES,
  TIME_CHOICES,
} from './options'
import { FEE_BANDS, NO_FILTERS, type Filters } from '@/lib/directory'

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
      <div className="max-h-[60dvh] space-y-5 overflow-y-auto px-6 py-4">
        <FilterChips label="Sort by" options={SORT_CHOICES} picked={[filters.sort]} onPick={sort => onChange({ sort })} />
        <FilterChips label="Support" options={SERVICE_CHOICES} picked={filters.services} onPick={id => onChange({ services: toggled(filters.services, id) })} />
        <FilterChips label="Profession" options={PROFESSION_CHOICES} picked={filters.professions} onPick={id => onChange({ professions: toggled(filters.professions, id) })} />
        <FilterChips label="Helps with" options={SPECIALTY_CHOICES} picked={filters.specialties} onPick={id => onChange({ specialties: toggled(filters.specialties, id) })} />
        <FilterChips label="Languages" options={LANGUAGE_CHOICES} picked={filters.languages} onPick={id => onChange({ languages: toggled(filters.languages, id) })} />
        <FilterChips label="Available" options={AVAILABILITY_CHOICES} picked={[filters.availability]} onPick={availability => onChange({ availability })} />
        <FilterChips label="Times" options={TIME_CHOICES} picked={filters.times} onPick={id => onChange({ times: toggled(filters.times, id) })} />
        <FilterChips label="Fee per session" options={FEE_BANDS} picked={[filters.feeBand]} onPick={feeBand => onChange({ feeBand })} />
        <FilterChips label="Rating" options={RATING_CHOICES} picked={[filters.minRating]} onPick={minRating => onChange({ minRating })} />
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
