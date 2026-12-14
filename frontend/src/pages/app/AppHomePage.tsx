import { ArrowRightIcon } from '@phosphor-icons/react'
import AppShell from '@/components/app/AppShell'
import MessagesCard from '@/components/app/home/MessagesCard'
import NextSession from '@/components/app/home/NextSession'
import PractitionerRow from '@/components/app/home/PractitionerRow'
import SessionCalendar from '@/components/app/sessions/SessionCalendar'
import Notice from '@/components/app/sessions/Notice'
import { useSessionDialogs } from '@/components/app/sessions/useSessionDialogs'
import { CLIENT } from '@/data/sampleDashboard'
import { nextSession, useSessions } from '@/lib/sessionStore'
import { greeting } from '@/lib/dates'
import { ROUTES } from '@/lib/routes'

// Copy: docs/design/copy/client/12-dashboard.md

/**
 * "Practitioners for you" is meant for clients with nothing booked.
 * On for now even with sessions booked, so it can be reviewed (owner, 2026-12-14).
 */
const SUGGEST_WHEN_BOOKED = true

export default function AppHomePage() {
  const sessions = useSessions()
  const next = nextSession(sessions)
  const { handlers, notice, dialogs } = useSessionDialogs()

  return (
    <AppShell>
      <h1 className="text-[24px] font-normal leading-tight">
        {greeting()}, {CLIENT.firstName}
      </h1>

      <Notice text={notice} />

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] rounded-card bg-card ring-1 ring-foreground/10 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:divide-x xl:divide-border">
        <NextSession session={next} {...handlers} />
        <div className="border-t border-border xl:border-t-0">
          <MessagesCard />
        </div>
      </div>

      <div className="mt-3">
        <SessionCalendar sessions={sessions} {...handlers} />
      </div>

      {(SUGGEST_WHEN_BOOKED || !next) && (
        <section aria-labelledby="for-you" className="mt-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="for-you" className="text-h3 font-normal">
              Practitioners for you
            </h2>
            <a href={ROUTES.find} className="group inline-flex items-center gap-1.5 text-small font-medium text-link">
              See more
              <ArrowRightIcon size={14} aria-hidden className="transition-transform duration-[180ms] group-hover:translate-x-1" />
            </a>
          </div>
          <div className="mt-3">
            <PractitionerRow />
          </div>
        </section>
      )}

      {dialogs}
    </AppShell>
  )
}
