import { ArrowLeftIcon, PhoneIcon } from '@phosphor-icons/react'
import OutlineButton from '@/components/OutlineButton'
import PageShell from '@/components/page/PageShell'
import RaisedButton from '@/components/RaisedButton'
import { CRISIS_CONTACTS } from '@/lib/contact'
import { ROUTES } from '@/lib/routes'

// Copy: docs/design/copy/public/08-crisis.md. Kept bare on purpose: no illustration, no marketing.
const tel = (phone: string) => `tel:${phone.replace(/\s/g, '')}`

export default function CrisisPage() {
  return (
    <PageShell>
      <div className="mx-auto max-w-[720px] px-5 pb-20 pt-14 md:pb-28 md:pt-20">
        <h1 className="text-[36px] font-normal leading-[1.1] text-foreground md:text-display">If you need help right now</h1>
        <p className="mt-4 text-[18px] leading-relaxed text-muted-foreground">Wellora isn't an emergency service.</p>

        <p className="mt-8 rounded-card bg-card p-6 text-[20px] leading-relaxed text-foreground ring-1 ring-foreground/15">
          If you or someone near you is in danger, call your local emergency number or go to the nearest hospital.
        </p>

        {CRISIS_CONTACTS.length > 0 && (
          <>
            <h2 className="mt-10 text-h3 font-normal text-foreground">To talk to someone now</h2>
            <ul className="mt-4 flex flex-col gap-3">
              {CRISIS_CONTACTS.map(c => (
                <li key={c.phone} className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <span className="flex flex-col">
                    <span className="text-[17px] font-medium text-foreground">{c.name}</span>
                    <span className="text-small text-muted-foreground">{c.hours}</span>
                  </span>
                  <RaisedButton href={tel(c.phone)} className="self-start" icon={<PhoneIcon size={16} weight="bold" aria-hidden />}>
                    Call {c.phone}
                  </RaisedButton>
                </li>
              ))}
            </ul>
          </>
        )}

        <p className="mt-8 text-body text-muted-foreground">You don't have to be sure it's a crisis to reach out.</p>
        <OutlineButton href={ROUTES.home} className="mt-8">
          <ArrowLeftIcon size={16} aria-hidden />
          Back to Wellora
        </OutlineButton>
      </div>
    </PageShell>
  )
}
