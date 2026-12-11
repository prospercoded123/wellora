import Faq from '@/components/faq/Faq'
import Hero from '@/components/Hero'
import HowItWorks from '@/components/how-it-works/HowItWorks'
import MeetPractitioners from '@/components/MeetPractitioners'
import Pricing from '@/components/Pricing'
import Verification from '@/components/Verification'
import WhoYouCanSee from '@/components/WhoYouCanSee'
import PolicyPage from '@/components/policy/PolicyPage'
import { refundPolicy } from '@/data/policies/refundPolicy'
import type { Policy } from '@/data/policies/types'
import { ROUTES } from '@/lib/routes'

// Policy pages by path. No router yet; any other path shows the home page.
const policyPages: Partial<Record<string, Policy>> = {
  [ROUTES.refunds]: refundPolicy,
}

export default function App() {
  const policy = policyPages[window.location.pathname.replace(/\/$/, '') || ROUTES.home]
  if (policy) return <PolicyPage policy={policy} />

  return (
    <main>
      <Hero />
      <Verification />
      <MeetPractitioners />
      <HowItWorks />
      <WhoYouCanSee />
      <Pricing />
      <Faq />
    </main>
  )
}
