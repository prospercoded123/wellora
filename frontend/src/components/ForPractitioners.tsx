import { ArrowRightIcon } from '@phosphor-icons/react'
import { CONTACT_ID, ROUTES } from '@/lib/routes'
import { SECTIONS } from '@/lib/sections'

// Copy: docs/design/copy/public/13-for-practitioners.md
// One quiet row for practitioners. There is no public sign-up (FR-45): Wellora invites them.

const CONTACT_HREF = `${ROUTES.forPractitioners}#${CONTACT_ID}`

export default function ForPractitioners() {
  return (
    <section id={SECTIONS.forPractitioners} aria-labelledby="for-practitioners-title" className="bg-background px-5 py-10 md:px-10 md:py-12">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-4 border-y border-border py-8 md:flex-row md:items-center md:justify-between md:gap-8">
        <div>
          <h2 id="for-practitioners-title" className="text-[18px] font-medium text-foreground md:text-h3">
            Are you a psychologist or occupational therapist?
          </h2>
          <p className="mt-1 text-small text-muted-foreground">We invite and verify every practitioner on Wellora.</p>
        </div>
        <a
          href={CONTACT_HREF}
          className="group inline-flex shrink-0 items-center gap-1.5 text-[15px] font-medium text-foreground underline-offset-4 hover:underline"
        >
          Get in touch
          <ArrowRightIcon
            size={15}
            weight="bold"
            aria-hidden
            className="transition-transform duration-[180ms] ease-out group-hover:translate-x-1"
          />
        </a>
      </div>
    </section>
  )
}
