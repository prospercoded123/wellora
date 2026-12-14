import { ArrowRightIcon, CalendarCheckIcon, ChatsCircleIcon, CurrencyNgnIcon, EyeSlashIcon } from '@phosphor-icons/react'
import FaqList from '@/components/faq/FaqList'
import ContactCard from '@/components/page/ContactCard'
import IconList, { type IconItem } from '@/components/page/IconList'
import NumberedList from '@/components/page/NumberedList'
import PageHero from '@/components/page/PageHero'
import PageSection from '@/components/page/PageSection'
import PageShell from '@/components/page/PageShell'
import RaisedButton from '@/components/RaisedButton'
import { FAQ_AUDIENCE, faqGroups } from '@/data/faq'
import { CONTACT_ID } from '@/lib/routes'
import therapistDark from '@/assets/illustrations/video-session-therapist-dark.webp'
import therapistLight from '@/assets/illustrations/video-session-therapist.webp'

// Copy: docs/design/copy/public/17-for-practitioners-page.md
const tools: IconItem[] = [
  { icon: CalendarCheckIcon, title: 'Your hours, your fees', detail: 'Set a fee for each service, your weekly hours and time off.' },
  { icon: ChatsCircleIcon, title: 'Video and private chat', detail: 'Meet and message clients inside Wellora.' },
  { icon: EyeSlashIcon, title: "Client contact details aren't shared", detail: "You talk through Wellora, and you don't see their email or phone number." },
  { icon: CurrencyNgnIcon, title: 'Paid to your bank account', detail: 'Clients pay before the session. We keep a commission shown in your agreement.' },
]

const steps = [
  { title: 'Get in touch', detail: "Tell us about your practice. We're invite-only for now." },
  { title: 'Accept your invite', detail: 'Set a password and read the practitioner agreement. The link works once and lasts 7 days.' },
  { title: 'We check your licence', detail: 'Upload the documents on your checklist. We check your licence on NAMMS.' },
  { title: 'Set up and go live', detail: 'Add your services, fees, hours and bank details.' },
]

export default function PractitionersPage() {
  return (
    <PageShell>
      <PageHero
        title="Practise on Wellora"
        lead="For psychologists and occupational therapists in Nigeria. You set your hours and fees. We handle booking and payment."
        art={{ dark: therapistDark, light: therapistLight, width: 700, height: 443 }}
      >
        <RaisedButton href={`#${CONTACT_ID}`} iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
          Get in touch
        </RaisedButton>
      </PageHero>
      <PageSection title="What you get">
        <IconList items={tools} />
      </PageSection>
      <PageSection title="How you join">
        <NumberedList items={steps} />
      </PageSection>
      <PageSection title="Questions practitioners ask">
        <FaqList items={faqGroups[FAQ_AUDIENCE.practitioners].items} />
      </PageSection>
      <ContactCard
        title="Thinking of joining?"
        body="Tell us a little about your practice and we'll get back to you about an invite."
        action="Get in touch"
        subject="Joining Wellora as a practitioner"
      />
    </PageShell>
  )
}
