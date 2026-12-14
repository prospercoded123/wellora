import { useId, type ReactNode } from 'react'

type PageSectionProps = {
  title: string
  lead?: string
  id?: string
  children: ReactNode
}

/** A section of an inner page: heading on the left, content on the right; stacked on phones. */
export default function PageSection({ title, lead, id, children }: PageSectionProps) {
  const titleId = useId()
  return (
    <section id={id} aria-labelledby={titleId} className="scroll-mt-8 px-5 md:px-10">
      <div className="mx-auto grid max-w-[1120px] gap-8 border-t border-border py-14 md:py-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <h2 id={titleId} className="text-[26px] font-normal leading-[1.2] text-foreground md:text-h2">
            {title}
          </h2>
          {lead && <p className="mt-3 max-w-[44ch] text-body text-muted-foreground">{lead}</p>}
        </div>
        <div>{children}</div>
      </div>
    </section>
  )
}
