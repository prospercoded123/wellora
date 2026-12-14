import { ArrowRightIcon } from '@phosphor-icons/react'
import NumberedList from '@/components/page/NumberedList'
import PageHero from '@/components/page/PageHero'
import PageSection from '@/components/page/PageSection'
import PageShell from '@/components/page/PageShell'
import RaisedButton from '@/components/RaisedButton'
import { findPractitionerHref } from '@/lib/sections'

// Copy: docs/design/copy/public/12-how-we-rank.md
const factors = [
  { title: 'Language', detail: "If you told us the languages you're comfortable in, practitioners who speak them come first. You can also choose to see only those practitioners." },
  { title: 'Your preferences', detail: 'Their services and specialties against what you picked.' },
  { title: 'Ratings', detail: "From clients who've had a session. A practitioner with only a few ratings is pulled towards the average, so a single 5-star rating doesn't beat forty ratings averaging 4.5." },
  { title: 'Soonest time', detail: 'Who can see you sooner.' },
]

export default function RankPage() {
  return (
    <PageShell>
      <PageHero title="How we rank practitioners" lead="Nobody can pay to be higher in the list.">
        <RaisedButton href={findPractitionerHref()} iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
          Find a practitioner
        </RaisedButton>
      </PageHero>
      <PageSection title="We sort by four things" lead="Next to each practitioner, you'll see why they matched, such as &quot;Speaks Yoruba&quot;.">
        <NumberedList items={factors} />
      </PageSection>
      <PageSection title="If you set no preferences">
        <p className="text-body text-muted-foreground">We sort by language, ratings and soonest time.</p>
      </PageSection>
    </PageShell>
  )
}
