import { ArrowRightIcon } from '@phosphor-icons/react'
import GlowCard from './glow/GlowCard'
import IconList from './page/IconList'
import RaisedButton from './RaisedButton'
import ThemedIllustration from './ThemedIllustration'
import verificationDark from '@/assets/illustrations/verification-dark.webp'
import verificationLight from '@/assets/illustrations/verification.webp'
import { profileChecks } from '@/data/verification'
import { ROUTES } from '@/lib/routes'
import { SECTIONS } from '@/lib/sections'

// Copy: docs/design/copy/public/04-verification.md
export default function Verification() {
  return (
    <section id={SECTIONS.verification} aria-labelledby="verification-title" className="overflow-x-clip bg-background px-5 py-16 md:px-10 md:py-24">
      <div className="mx-auto max-w-[1180px]">
        <div className="max-w-[620px]">
          <h2 id="verification-title" className="text-[30px] font-normal leading-[1.15] text-foreground md:text-[40px]">
            Every practitioner is checked first
          </h2>
          <p className="mt-3 text-body text-muted-foreground">
            You shouldn't have to wonder who's on the other side of the screen.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:mt-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-6">
          <GlowCard>
            <div className="flex h-full flex-col p-6 md:p-10">
              <p className="max-w-[520px] text-body text-foreground">
                Before anyone appears on Wellora, we invite them and check their licence on NAMMS.
              </p>

              <p className="mt-8 text-small font-medium text-muted-foreground">On every profile you'll see:</p>
              <div className="mt-3">
                <IconList items={profileChecks} />
              </div>

              <div className="mt-auto pt-8">
                <RaisedButton href={ROUTES.howWeVerify} iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
                  See how we verify
                </RaisedButton>
              </div>
            </div>
          </GlowCard>

          <GlowCard>
            <div className="flex h-full flex-col p-6 md:p-10">
              <ThemedIllustration
                dark={verificationDark}
                light={verificationLight}
                alt=""
                width={700}
                height={451}
                loading="lazy"
                className="mx-auto w-full max-w-[400px]"
              />
              <h3 className="mt-8 text-h3 font-normal text-foreground">Always up to date</h3>
              <p className="mt-2 text-body text-muted-foreground">You can only book someone whose licence is current.</p>
            </div>
          </GlowCard>
        </div>
      </div>
    </section>
  )
}
