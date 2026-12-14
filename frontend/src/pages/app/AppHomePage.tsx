import { useState } from 'react'
import { ArrowRightIcon, CheckCircleIcon } from '@phosphor-icons/react'
import AppShell from '@/components/app/AppShell'
import MessagesCard from '@/components/app/home/MessagesCard'
import NextSession from '@/components/app/home/NextSession'
import SessionCalendar from '@/components/app/home/SessionCalendar'
import { CancelDialog, RescheduleDialog } from '@/components/app/home/SessionDialogs'
import { useSessions } from '@/components/app/home/useSessions'
import Suggestions from '@/components/start/Suggestions'
import { CLIENT } from '@/data/sampleDashboard'
import type { Session } from '@/lib/booking'
import { greeting } from '@/lib/dates'
import { ROUTES } from '@/lib/routes'

// Copy: docs/design/copy/client/12-dashboard.md

/**
 * "Practitioners for you" is meant for clients with nothing booked.
 * On for now even with sessions booked, so it can be reviewed (owner, 2026-12-14).
 */
const SUGGEST_WHEN_BOOKED = true

export default function AppHomePage() {
  const { sessions, next, notice, cancel, reschedule } = useSessions()
  const [cancelling, setCancelling] = useState<Session | null>(null)
  const [moving, setMoving] = useState<Session | null>(null)
  const handlers = { onCancel: setCancelling, onReschedule: setMoving }

  return (
    <AppShell>
      <p className="text-[17px] text-muted-foreground">{greeting()},</p>
      <h1 className="text-[36px] font-normal leading-[1.1] md:text-[44px]">{CLIENT.firstName}</h1>

      <p role="status" className={notice ? 'settle-in mt-4 flex items-center gap-2 rounded-input border border-border px-4 py-3 text-small' : 'sr-only'}>
        {notice && <CheckCircleIcon size={18} weight="fill" className="shrink-0 text-positive" aria-hidden />}
        {notice}
      </p>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] rounded-card bg-card ring-1 ring-foreground/10 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:divide-x xl:divide-border">
        <NextSession session={next} {...handlers} />
        <div className="border-t border-border xl:border-t-0">
          <MessagesCard />
        </div>
      </div>

      <div className="mt-4">
        <SessionCalendar sessions={sessions} {...handlers} />
      </div>

      {(SUGGEST_WHEN_BOOKED || !next) && (
        <section aria-labelledby="for-you" className="mt-8">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="for-you" className="text-h3 font-normal">
              Practitioners for you
            </h2>
            <a href={ROUTES.find} className="group inline-flex items-center gap-1.5 text-small font-medium text-link">
              See more
              <ArrowRightIcon size={14} aria-hidden className="transition-transform duration-[180ms] group-hover:translate-x-1" />
            </a>
          </div>
          <div className="mt-4">
            <Suggestions grid />
          </div>
        </section>
      )}

      {cancelling && (
        <CancelDialog
          session={cancelling}
          onClose={() => setCancelling(null)}
          onConfirm={() => {
            cancel(cancelling)
            setCancelling(null)
          }}
        />
      )}
      {moving && (
        <RescheduleDialog
          session={moving}
          onClose={() => setMoving(null)}
          onConfirm={startsAt => {
            reschedule(moving, startsAt)
            setMoving(null)
          }}
        />
      )}
    </AppShell>
  )
}
