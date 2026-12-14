import { useId, useState } from 'react'
import { ArrowRightIcon, PlusIcon } from '@phosphor-icons/react'
import type { Faq } from '@/data/faq'

/*
 * FAQ accordion on ink. One answer open at a time, the first open to start. The plus turns into
 * a close mark and the answer slides open (named effect: Answer open).
 */
export default function FaqList({ items }: { items: Faq[] }) {
  const [open, setOpen] = useState<number | null>(0)
  const base = useId()

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item, i) => {
        const expanded = open === i
        const buttonId = `${base}-q${i}`
        const answerId = `${base}-a${i}`
        return (
          <li
            key={item.question}
            className={`rounded-card ring-1 transition-colors duration-200 ${
              expanded ? 'bg-card ring-foreground/15' : 'bg-foreground/[0.03] ring-foreground/10 hover:bg-foreground/[0.05]'
            }`}
          >
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={expanded}
                aria-controls={answerId}
                onClick={() => setOpen(expanded ? null : i)}
                className="flex w-full items-center gap-4 rounded-card px-5 py-4 text-left md:px-6 md:py-5"
              >
                <span className="flex-1 text-[16px] font-medium leading-snug text-foreground md:text-[17px]">{item.question}</span>
                <span
                  aria-hidden="true"
                  className={`grid size-8 shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    expanded ? 'raised rotate-45 text-brand-foreground' : 'text-foreground ring-1 ring-foreground/25'
                  }`}
                >
                  <PlusIcon size={15} weight="bold" />
                </span>
              </button>
            </h3>
            <div
              id={answerId}
              role="region"
              aria-labelledby={buttonId}
              inert={!expanded}
              className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
              }`}
            >
              <div className="overflow-hidden">
                <div className="px-5 pb-5 text-[15px] leading-relaxed text-muted-foreground md:px-6 md:pr-16">
                  <p>{item.answer}</p>
                  {item.link && (
                    <a href={item.link.href} className="group mt-2 inline-flex items-center gap-1.5 font-medium text-link hover:underline">
                      {item.link.label}
                      <ArrowRightIcon size={14} weight="bold" aria-hidden className="transition-transform duration-[180ms] ease-out group-hover:translate-x-1" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
