import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowsOutSimpleIcon, LockSimpleIcon, MinusIcon, MoonIcon, SunIcon, UserIcon, XIcon } from '@phosphor-icons/react'
import Logo from '../Logo'
import PanelScanner from '../PanelScanner'
import { LANGUAGE_OPTIONS, PREVIEW_SECTIONS, SUPPORT_TYPES, TIME_IDS, TOPICS, type Answers, type Option, type PreviewSection } from '@/data/preferences'
import { naira } from '@/lib/format'

/*
 * The left side of the start pages (desktop): a zoomed-in window on the reader's own profile that
 * fills in as they pick and type (Settle in). It runs off the right and bottom edges, so it reads
 * as close up. It says "Only you see this": practitioners never see these answers.
 * A picture of the form beside it, so screen readers skip it.
 */

const chosen = (options: Option[], picked: string[]) => options.filter(o => picked.includes(o.id))

function budgetText({ budgetMin, budgetMax }: Answers) {
  if (budgetMin && budgetMax) return `${naira(Number(budgetMin))} - ${naira(Number(budgetMax))}`
  if (budgetMin) return `From ${naira(Number(budgetMin))}`
  if (budgetMax) return `Up to ${naira(Number(budgetMax))}`
  return null
}

/**
 * How far to slide the page up so the section being answered sits inside the window. Zero when it
 * already fits. Measured again when an answer makes a row taller or the window resizes.
 */
function useShift(active: PreviewSection | undefined, answers: Answers) {
  const frame = useRef<HTMLDivElement>(null)
  const [shift, setShift] = useState(0)

  useLayoutEffect(() => {
    const measure = () => {
      const view = frame.current
      const row = view?.querySelector<HTMLElement>('[data-active]')
      setShift(view && row ? Math.max(0, row.offsetTop + row.offsetHeight + 48 - view.clientHeight) : 0)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [active, answers])

  return [frame, shift] as const
}

const WINDOW_BUTTONS = [
  { color: 'bg-mac-close', icon: XIcon },
  { color: 'bg-mac-minimise', icon: MinusIcon },
  { color: 'bg-mac-zoom', icon: ArrowsOutSimpleIcon },
]

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const isWeekend = (day: number) => day >= 5

const chip = 'settle-in rounded-btn bg-mock-fill px-3.5 py-1.5 text-[15px] font-medium text-mock-text ring-1 ring-mock-line'
const blank = <span className="block h-3 w-24 rounded-full bg-mock-fill" />

type TileProps = { title: string; active: boolean; count?: number; className?: string; children: ReactNode }

/** One block of the profile. The one being asked about is lit; the badge counts the picks. */
function Tile({ title, active, count, className = '', children }: TileProps) {
  return (
    <div
      data-active={active || undefined}
      className={`rounded-tile border p-4 transition-[border-color,background-color,transform] duration-500 ${
        active ? '-translate-y-0.5 border-mock-accent bg-mock-fill' : 'border-mock-line bg-mock-card'
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-small text-mock-muted">{title}</p>
        {!!count && <span className="settle-in rounded-btn bg-mock-surface px-2 text-caption font-medium text-mock-muted ring-1 ring-mock-line">{count}</span>}
      </div>
      <div className="mt-2">{children}</div>
    </div>
  )
}

/** A week at a glance: the picked mornings, evenings and weekends light up, one day after another. */
function Week({ times }: { times: string[] }) {
  const rows = [
    { icon: SunIcon, weekday: TIME_IDS.mornings },
    { icon: MoonIcon, weekday: TIME_IDS.evenings },
  ]
  return (
    <div className="grid grid-cols-[14px_repeat(7,minmax(0,1fr))] items-center gap-1">
      <span />
      {DAYS.map((day, i) => (
        <span key={i} className="text-center text-caption text-mock-muted">
          {day}
        </span>
      ))}
      {rows.map(({ icon: RowIcon, weekday }) => (
        <Fragment key={weekday}>
          <RowIcon size={14} className="text-mock-muted" />
          {DAYS.map((_, i) => {
            const on = times.includes(isWeekend(i) ? TIME_IDS.weekends : weekday)
            return (
              <span
                key={i}
                className={`h-6 rounded-[6px] transition-[background-color,transform] duration-500 ${on ? 'scale-100 bg-mock-accent' : 'scale-90 bg-mock-fill'}`}
                style={{ transitionDelay: `${i * 45}ms` }}
              />
            )
          })}
        </Fragment>
      ))}
    </div>
  )
}

export default function ProfilePreview({ answers, active }: { answers: Answers; active?: PreviewSection }) {
  const topics = chosen(TOPICS, answers.topics)
  const support = chosen(SUPPORT_TYPES, answers.support)
  const budget = budgetText(answers)
  const [frame, shift] = useShift(active, answers)
  const answered = [topics.length, support.length, answers.languages.length, answers.times.length, budget].filter(Boolean).length

  return (
    <aside className="relative hidden overflow-hidden rounded-block bg-card ring-1 ring-foreground/10 lg:block" aria-hidden="true">
      <PanelScanner />
      <div className="relative p-8">
        <Logo />
      </div>

      <div className="absolute -bottom-6 -right-6 left-10 top-28 flex flex-col overflow-hidden rounded-tl-block border border-mock-line bg-mock-surface shadow-[0_24px_60px_var(--device-shadow)]">
        <div className="relative z-10 flex items-center gap-2 border-b border-mock-line bg-mock-surface px-5 py-3">
          {WINDOW_BUTTONS.map(({ color, icon: ButtonIcon }) => (
            <span key={color} className={`grid size-3.5 place-items-center rounded-full text-ink/70 ${color}`}>
              <ButtonIcon size={9} weight="bold" />
            </span>
          ))}
          <span className="ml-3 flex items-center gap-1.5 rounded-btn bg-mock-fill px-4 py-1 text-small text-mock-muted">
            <LockSimpleIcon size={12} />
            Only you see this
          </span>
        </div>

        <div ref={frame} className="min-h-0 flex-1">
          <div className="relative p-6 pr-12 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ transform: `translateY(-${shift}px)` }}>
            <div className="flex items-center gap-4">
              <span className="grid size-14 place-items-center rounded-tile bg-mock-fill text-mock-accent ring-1 ring-mock-line">
                <UserIcon size={28} />
              </span>
              <div className="flex-1">
                <p className="text-[22px] leading-tight text-mock-text">Your profile</p>
                {/* One segment lights for each question answered */}
                <div className="mt-2 flex gap-1">
                  {Object.values(PREVIEW_SECTIONS).map((section, i) => (
                    <span key={section} className={`h-1.5 w-7 rounded-full transition-colors duration-500 ${i < answered ? 'bg-mock-accent' : 'bg-mock-fill'}`} />
                  ))}
                </div>
              </div>
            </div>

            {/* The two headline figures */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                { section: PREVIEW_SECTIONS.budget, value: budget, label: 'Budget per session' },
                { section: PREVIEW_SECTIONS.support, value: support.map(o => o.short ?? o.label).join(', '), label: 'Support' },
              ].map(({ section, value, label }) => (
                <div key={section} data-active={active === section || undefined}>
                  <div className="flex min-h-9 items-center">
                    {value ? <p className="settle-in text-[22px] font-medium leading-tight text-mock-text">{value}</p> : blank}
                  </div>
                  <p className={`mt-1 text-small transition-colors duration-500 ${active === section ? 'text-mock-accent' : 'text-mock-muted'}`}>{label}</p>
                </div>
              ))}
            </div>

            <Tile title="Talking about" active={active === PREVIEW_SECTIONS.topics} count={topics.length} className="mt-5">
              <div className="flex min-h-9 flex-wrap items-center gap-2">
                {topics.length
                  ? topics.map(o => (
                      <span key={o.id} className={chip}>
                        {o.label}
                      </span>
                    ))
                  : blank}
              </div>
            </Tile>

            <div className="mt-3 grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-3">
              <Tile title="Languages" active={active === PREVIEW_SECTIONS.languages} count={answers.languages.length}>
                <div className="flex flex-wrap gap-1.5">
                  {LANGUAGE_OPTIONS.map(o => {
                    const on = answers.languages.includes(o.id)
                    return (
                      <span
                        key={o.id}
                        className={`grid size-10 place-items-center rounded-full text-small font-medium transition-[background-color,color,transform] duration-500 ${
                          on ? 'scale-100 bg-mock-accent text-mock-surface' : 'scale-90 bg-mock-fill text-mock-muted'
                        }`}
                      >
                        {o.short}
                      </span>
                    )
                  })}
                </div>
                {answers.onlyMyLanguage && <p className="settle-in mt-2 text-small text-mock-positive">My languages only</p>}
              </Tile>
              <Tile title="Good times" active={active === PREVIEW_SECTIONS.times}>
                <Week times={answers.times} />
              </Tile>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}
