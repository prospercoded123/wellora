import { useState } from 'react'
import { ArrowRightIcon } from '@phosphor-icons/react'
import FaqList from './FaqList'
import GlowCard from '../glow/GlowCard'
import RaisedButton from '../RaisedButton'
import SegmentedTabs, { panelId, tabId } from '../tabs/SegmentedTabs'
import { FAQ_AUDIENCE, faqGroups, type FaqAudience, type FaqGroup } from '@/data/faq'

// Copy: docs/design/copy/public/09-faq.md

const ID = 'faq'

/*
 * Desktop (owner's sketch): heading and audience tabs top left, the help card at the bottom left,
 * questions on the right. Phones: heading, tabs, questions, then the help card.
 * The help card follows the tab: support for clients, joining for practitioners.
 */
/** `showHelp` hides the help card on pages that have their own contact block. */
export default function Faq({ showHelp = true }: { showHelp?: boolean }) {
  const [audience, setAudience] = useState<FaqAudience>(FAQ_AUDIENCE.clients)
  const group = faqGroups[audience]

  return (
    <section id="faq" aria-labelledby="faq-title" className="overflow-x-clip bg-background px-5 py-16 md:px-10 md:py-24">
      <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
        <div className="flex flex-col">
          <h2 id="faq-title" className="text-[30px] font-normal leading-[1.15] text-foreground md:text-[40px]">
            Questions people ask us
          </h2>
          <SegmentedTabs
            label="Questions for"
            idPrefix={ID}
            options={Object.values(faqGroups).map(g => ({ id: g.id, label: g.tab }))}
            value={audience}
            onChange={setAudience}
            className="mt-6 self-start"
          />

          {showHelp && (
            <GlowCard className="mt-10 hidden lg:mt-auto lg:block lg:pt-10">
              <HelpCard help={group.help} />
            </GlowCard>
          )}
        </div>

        <div
          key={audience}
          id={panelId(ID, audience)}
          role="tabpanel"
          aria-labelledby={tabId(ID, audience)}
          className="step-swap"
        >
          <FaqList items={group.items} />
        </div>

        {showHelp && (
          <GlowCard className="lg:hidden">
            <HelpCard help={group.help} />
          </GlowCard>
        )}
      </div>
    </section>
  )
}

function HelpCard({ help }: { help: FaqGroup['help'] }) {
  return (
    <div className="flex flex-col p-6 md:p-8">
      <h3 className="text-h3 font-normal text-foreground">{help.title}</h3>
      <p className="mt-2 max-w-[380px] text-body text-muted-foreground">{help.body}</p>
      <RaisedButton href={help.href} className="mt-6 self-start" iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
        {help.action}
      </RaisedButton>
    </div>
  )
}
