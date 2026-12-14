import { ArrowRightIcon } from '@phosphor-icons/react'
import ClosingCta from '@/components/ClosingCta'
import IconList from '@/components/page/IconList'
import NumberedList from '@/components/page/NumberedList'
import PageHero from '@/components/page/PageHero'
import PageSection from '@/components/page/PageSection'
import PageShell from '@/components/page/PageShell'
import RaisedButton from '@/components/RaisedButton'
import { profileChecks } from '@/data/verification'
import { findPractitionerHref } from '@/lib/sections'
import verificationDark from '@/assets/illustrations/verification-dark.webp'
import verificationLight from '@/assets/illustrations/verification.webp'

// Copy: docs/design/copy/public/15-how-we-verify.md
const steps = [
  { title: 'We send an invite', detail: 'Nobody can sign themselves up as a practitioner. We invite each one.' },
  { title: 'They send their documents', detail: 'Each profession has its own checklist. We only use the documents to check the licence.' },
  { title: 'We check the licence', detail: 'Our team checks it on NAMMS and records who checked it, what they saw and when it expires.' },
  { title: 'We decide', detail: "A profile can't go live without a recorded approval. We can also ask for more evidence or say no." },
]

const later = [
  { title: 'Checked again every year', detail: 'We check licences again each year and keep track of when they expire.' },
  { title: 'Expired licence', detail: "The profile is hidden and can't take new bookings until we've checked the renewal." },
  { title: 'Suspended practitioner', detail: 'We cancel their upcoming sessions, refund them in full and tell the clients.' },
]

export default function VerifyPage() {
  return (
    <PageShell>
      <PageHero
        title="How we verify practitioners"
        lead="You shouldn't have to wonder who's on the other side of the screen."
        art={{ dark: verificationDark, light: verificationLight, width: 700, height: 451 }}
      >
        <RaisedButton href={findPractitionerHref()} iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
          Find a practitioner
        </RaisedButton>
      </PageHero>
      <PageSection title="Before anyone appears on Wellora">
        <NumberedList items={steps} />
      </PageSection>
      <PageSection title="After they join">
        <NumberedList items={later} />
      </PageSection>
      <PageSection title="What you'll see on a profile" lead="Verification confirms a licence. It isn't a promise about how a session will go.">
        <IconList items={profileChecks} />
      </PageSection>
      <ClosingCta />
    </PageShell>
  )
}
