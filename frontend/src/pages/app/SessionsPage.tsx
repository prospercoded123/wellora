import { useState } from 'react'
import { ArrowRightIcon } from '@phosphor-icons/react'
import AppShell from '@/components/app/AppShell'
import DayPanel from '@/components/app/sessions/DayPanel'
import NeedsYou from '@/components/app/sessions/NeedsYou'
import Notice from '@/components/app/sessions/Notice'
import RegularTab from '@/components/app/sessions/RegularTab'
import SessionCalendar from '@/components/app/sessions/SessionCalendar'
import SessionList from '@/components/app/sessions/SessionList'
import TestsTab from '@/components/app/sessions/TestsTab'
import { useSessionDialogs } from '@/components/app/sessions/useSessionDialogs'
import RaisedButton from '@/components/RaisedButton'
import SegmentedTabs, { panelId, tabId } from '@/components/tabs/SegmentedTabs'
import { isUpcoming } from '@/lib/booking'
import { dayKey } from '@/lib/dates'
import { ROUTES, SESSION_TABS, TAB_PARAM, type SessionTab } from '@/lib/routes'
import { nextSession, useSessions } from '@/lib/sessionStore'

// Copy: docs/design/copy/client/05-sessions.md

const ID = 'sessions'
const TABS: { id: SessionTab; label: string }[] = [
  { id: SESSION_TABS.upcoming, label: 'Upcoming' },
  { id: SESSION_TABS.past, label: 'Past' },
  { id: SESSION_TABS.regular, label: 'Regular' },
  { id: SESSION_TABS.tests, label: 'Tests' },
]

/** `?tab=` opens a tab, so search and links can reach it. */
const tabFromUrl = () => TABS.find(t => t.id === new URLSearchParams(window.location.search).get(TAB_PARAM))?.id ?? SESSION_TABS.upcoming

/** Everything about the client's sessions: a month, the picked day, and lists to act from. */
export default function SessionsPage() {
  const sessions = useSessions()
  const { handlers, notice, dialogs } = useSessionDialogs()
  const [tab, setTab] = useState<SessionTab>(tabFromUrl)
  // Starts on the next session's day, so the panel has something to show.
  const [day, setDay] = useState(() => dayKey(nextSession(sessions)?.startsAt ?? new Date()))

  const upcoming = sessions.filter(s => isUpcoming(s)).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
  const past = sessions.filter(s => !isUpcoming(s)).sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime())

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[24px] font-normal leading-tight">Your sessions</h1>
        <RaisedButton href={ROUTES.find} className="!h-10 !px-4" iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
          Book a session
        </RaisedButton>
      </div>

      <Notice text={notice} />
      <NeedsYou sessions={sessions} handlers={handlers} />

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] items-start gap-3 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SessionCalendar sessions={sessions} {...handlers} selected={day} onSelectDay={setDay} />
        <DayPanel day={day} sessions={sessions} handlers={handlers} />
      </div>

      <SegmentedTabs label="Show" idPrefix={ID} options={TABS} value={tab} onChange={setTab} className="mt-5 max-w-full" />
      <div key={tab} id={panelId(ID, tab)} role="tabpanel" aria-labelledby={tabId(ID, tab)} className="step-swap mt-3">
        {tab === SESSION_TABS.upcoming && <SessionList sessions={upcoming} handlers={handlers} empty="No sessions yet. When you book one, it'll show up here." />}
        {tab === SESSION_TABS.past && <SessionList sessions={past} handlers={handlers} empty="Nothing here yet. Your finished sessions will appear here." />}
        {tab === SESSION_TABS.regular && <RegularTab sessions={sessions} handlers={handlers} />}
        {tab === SESSION_TABS.tests && <TestsTab />}
      </div>

      {dialogs}
    </AppShell>
  )
}
