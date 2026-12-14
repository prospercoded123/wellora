import { ArrowRightIcon } from '@phosphor-icons/react'
import FaqList from './faq/FaqList'
import RaisedButton from './RaisedButton'
import ThemedIllustration from './ThemedIllustration'
import privacyDark from '@/assets/illustrations/privacy-dark.webp'
import privacyLight from '@/assets/illustrations/privacy.webp'
import { privacyQuestions } from '@/data/faq'
import { ROUTES } from '@/lib/routes'
import { SECTIONS } from '@/lib/sections'

// Copy: docs/design/copy/public/07-privacy.md
export default function PrivacyPromise() {
  return (
    <section id={SECTIONS.privacy} aria-labelledby="privacy-title" className="overflow-x-clip bg-background px-5 py-16 md:px-10 md:py-24">
      <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
        <div className="flex flex-col items-start">
          <h2 id="privacy-title" className="text-[30px] font-normal leading-[1.15] text-foreground md:text-[40px]">
            Your sessions stay yours
          </h2>
          <p className="mt-3 text-body text-muted-foreground">Plain answers first. The full policy is one click away.</p>
          <RaisedButton href={ROUTES.privacy} className="mt-6" iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
            Read our privacy policy
          </RaisedButton>
          <ThemedIllustration
            dark={privacyDark}
            light={privacyLight}
            alt=""
            width={700}
            height={758}
            loading="lazy"
            className="mt-10 hidden h-auto w-full max-w-[300px] lg:block"
          />
        </div>
        <FaqList items={privacyQuestions} />
      </div>
    </section>
  )
}
