import { PhoneIcon } from '@phosphor-icons/react'
import Faq from '@/components/faq/Faq'
import OutlineButton from '@/components/OutlineButton'
import ContactCard from '@/components/page/ContactCard'
import PageHero from '@/components/page/PageHero'
import PageShell from '@/components/page/PageShell'
import { ROUTES } from '@/lib/routes'
import armchairsDark from '@/assets/illustrations/talking-armchairs-dark.webp'
import armchairsLight from '@/assets/illustrations/talking-armchairs.webp'

// Copy: docs/design/copy/public/18-help.md
export default function HelpPage() {
  return (
    <PageShell>
      <PageHero
        title="Help and support"
        lead="Answers to common questions, and how to reach a person."
        art={{ dark: armchairsDark, light: armchairsLight, width: 700, height: 500 }}
      >
        <OutlineButton href={ROUTES.crisis}>
          <PhoneIcon size={16} aria-hidden />
          Need help now?
        </OutlineButton>
      </PageHero>
      <Faq showHelp={false} />
      <ContactCard
        title="Still have questions?"
        body="Send us a message and a person on our team will get back to you. Please leave out health details and what was said in a session."
        action="Contact support"
        subject="Help with Wellora"
      />
    </PageShell>
  )
}
