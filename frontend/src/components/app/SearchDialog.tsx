import { useMemo, useState, type KeyboardEvent } from 'react'
import { ArrowElbowDownLeftIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'
import Dialog from './Dialog'
import { SEARCH_ITEMS } from '@/data/searchIndex'

const RESULTS_ID = 'search-results'

/** Every word typed must appear in the label, its trail or its other words. */
function find(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return SEARCH_ITEMS.filter(item => {
    const text = [item.label, ...item.path, item.words ?? ''].join(' ').toLowerCase()
    return words.every(word => text.includes(word))
  })
}

/** Jumps to any page or setting. Arrows move, Enter opens. */
export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const results = useMemo(() => find(query), [query])

  const open = (href: string) => {
    onClose()
    window.location.assign(href)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (step && results.length) {
      e.preventDefault()
      const next = (active + step + results.length) % results.length
      setActive(next)
      document.getElementById(`result-${next}`)?.scrollIntoView({ block: 'nearest' })
    }
    if (e.key === 'Enter' && results[active]) open(results[active].href)
  }

  return (
    <Dialog title="Search" hideTitle onClose={onClose} className="mt-[10vh] max-w-[560px]">
      <div className="flex items-center gap-3 border-b border-border px-4">
        <MagnifyingGlassIcon size={20} className="shrink-0 text-muted-foreground" aria-hidden />
        <input
          autoFocus
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-controls={RESULTS_ID}
          aria-activedescendant={results[active] ? `result-${active}` : undefined}
          aria-label="Search pages and settings"
          placeholder="Search pages and settings"
          value={query}
          onChange={e => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          className="h-14 w-full bg-transparent text-[16px] outline-none placeholder:text-subtle"
        />
      </div>
      <ul id={RESULTS_ID} role="listbox" aria-label="Results" className="max-h-[50vh] overflow-y-auto p-2">
        {results.map((item, i) => (
          <li
            key={`${item.path.join()}-${item.label}`}
            id={`result-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseMove={() => setActive(i)}
            onClick={() => open(item.href)}
            className={`flex cursor-pointer items-center justify-between gap-3 rounded-input px-3 py-2.5 ${i === active ? 'bg-foreground/[0.07]' : ''}`}
          >
            <span className="min-w-0">
              <span className="block text-[15px]">{item.label}</span>
              {item.path.length > 0 && <span className="block text-caption text-muted-foreground">{item.path.join(' › ')}</span>}
            </span>
            {i === active && <ArrowElbowDownLeftIcon size={16} className="shrink-0 text-muted-foreground" aria-hidden />}
          </li>
        ))}
        {!results.length && <li className="px-3 py-6 text-center text-small text-muted-foreground">Nothing matches “{query}”.</li>}
      </ul>
    </Dialog>
  )
}
