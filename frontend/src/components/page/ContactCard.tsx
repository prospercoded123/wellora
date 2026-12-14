import { PaperPlaneRightIcon } from '@phosphor-icons/react'
import RaisedButton from '../RaisedButton'
import { SUPPORT_EMAIL } from '@/lib/contact'
import { CONTACT_ID } from '@/lib/routes'

type ContactCardProps = { title: string; body: string; action: string; subject: string }

/** How to reach a person. Shows the button only once a support address exists (lib/contact.ts). */
export default function ContactCard({ title, body, action, subject }: ContactCardProps) {
  return (
    <section id={CONTACT_ID} aria-labelledby={`${CONTACT_ID}-title`} className="scroll-mt-8 px-5 pb-16 md:px-10 md:pb-24">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-6 rounded-card bg-card p-6 ring-1 ring-foreground/10 md:flex-row md:items-center md:justify-between md:p-10">
        <div>
          <h2 id={`${CONTACT_ID}-title`} className="text-h3 font-normal text-foreground">
            {title}
          </h2>
          <p className="mt-2 max-w-[52ch] text-body text-muted-foreground">{body}</p>
        </div>
        {SUPPORT_EMAIL ? (
          <RaisedButton
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`}
            className="shrink-0 self-start"
            iconEnd={<PaperPlaneRightIcon size={16} weight="bold" aria-hidden />}
          >
            {action}
          </RaisedButton>
        ) : (
          <p className="shrink-0 text-small font-medium text-muted-foreground">Our contact details are coming soon.</p>
        )}
      </div>
    </section>
  )
}
