import AppShell from '@/components/app/AppShell'
import FindPractitioners from '@/components/find/FindPractitioners'
import { CLIENT } from '@/data/sampleDashboard'

/** Find inside the dashboard. */
export default function FindPage() {
  return (
    <AppShell>
      <FindPractitioners title={`Welcome, ${CLIENT.firstName}`} />
    </AppShell>
  )
}
