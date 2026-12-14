import ClosingCta from '@/components/ClosingCta'
import FaqList from '@/components/faq/FaqList'
import PageSection from '@/components/page/PageSection'
import PageShell from '@/components/page/PageShell'
import Pricing from '@/components/Pricing'
import { moneyQuestions } from '@/data/faq'

// Copy: docs/design/copy/public/06-pricing.md and 16-pricing-page.md
export default function PricingPage() {
  return (
    <PageShell>
      <Pricing pageTitle />
      <PageSection title="Money questions">
        <FaqList items={moneyQuestions} />
      </PageSection>
      <ClosingCta />
    </PageShell>
  )
}
