import { useMemo } from 'react'
import { ArrowRightIcon, CheckCircleIcon, InfoIcon, MinusCircleIcon } from '@phosphor-icons/react'
import PageShell from '../page/PageShell'
import RaisedButton from '../RaisedButton'
import type { Policy, PolicyBlock } from '@/data/policies/types'
import { CONTACT_ID, ROUTES } from '@/lib/routes'
import { useActiveSection } from '@/lib/useActiveSection'

/*
 * A formal policy page on ink: plain summary first, an optional at-a-glance table, then numbered
 * sections with a contents list that pins beside them on desktop and follows the reader.
 * Reading width stays near 68 characters.
 */

const HELP_HREF = `${ROUTES.help}#${CONTACT_ID}`

function Block({ block }: { block: PolicyBlock }) {
  if (typeof block === 'string') return <p>{block}</p>
  if ('list' in block)
    return (
      <ul className="flex flex-col gap-2">
        {block.list.map(item => (
          <li key={item} className="flex gap-3">
            <span aria-hidden="true" className="mt-[11px] size-1.5 shrink-0 rounded-full bg-sky" />
            {item}
          </li>
        ))}
      </ul>
    )
  if ('steps' in block)
    return (
      <ol className="flex flex-col gap-3">
        {block.steps.map((item, i) => (
          <li key={item} className="flex gap-3">
            <span aria-hidden="true" className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-foreground/10 text-small font-medium text-foreground">
              {i + 1}
            </span>
            {item}
          </li>
        ))}
      </ol>
    )
  return (
    <dl className="divide-y divide-border border-y border-border">
      {block.terms.map(([term, meaning]) => (
        <div key={term} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr] sm:gap-6">
          <dt className="font-medium text-foreground">{term}</dt>
          <dd>{meaning}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function PolicyPage({ policy }: { policy: Policy }) {
  const ids = useMemo(() => policy.sections.map(s => s.id), [policy])
  const active = useActiveSection(ids)

  return (
    <PageShell>
      <div className="px-5 pb-20 pt-14 md:px-10 md:pb-28 md:pt-20">
        <div className="mx-auto max-w-[1120px]">
          {/* Title */}
          <div className="max-w-[720px]">
            <p className="text-small font-medium uppercase tracking-[0.12em] text-muted-foreground">Policies</p>
            <h1 className="mt-3 text-[36px] font-normal leading-[1.1] text-foreground md:text-[48px]">{policy.title}</h1>
            <p className="mt-4 text-small text-muted-foreground">Last updated {policy.updated}</p>
            {policy.draft && (
              <p className="mt-4 rounded-input border border-border px-4 py-3 text-small text-foreground">
                This is a draft. A lawyer hasn't reviewed it yet.
              </p>
            )}
          </div>

          {/* In short */}
          <section aria-labelledby="in-short" className="mt-10 max-w-[820px] rounded-card bg-card p-6 ring-1 ring-foreground/10 md:p-8">
            <h2 id="in-short" className="flex items-center gap-2 text-small font-medium text-info">
              <InfoIcon size={18} weight="fill" aria-hidden />
              In short
            </h2>
            <p className="mt-3 text-[18px] leading-relaxed text-foreground">{policy.summary}</p>
          </section>

          {/* At a glance */}
          {policy.glance && (
            <section aria-labelledby="at-a-glance" className="mt-12 max-w-[820px]">
              <h2 id="at-a-glance" className="text-h3 font-normal text-foreground">
                {policy.glance.title}
              </h2>
              <table className="mt-4 w-full border-collapse text-left text-[15px]">
                <thead className="sr-only">
                  <tr>
                    <th scope="col">Situation</th>
                    <th scope="col">What happens</th>
                  </tr>
                </thead>
                <tbody>
                  {policy.glance.rows.map(row => (
                    <tr key={row.when} className="border-b border-border">
                      <th scope="row" className="py-3.5 pr-4 font-normal text-muted-foreground">
                        {row.when}
                      </th>
                      <td className="py-3.5 text-right font-medium text-foreground">
                        <span className="inline-flex items-center gap-2">
                          {row.outcome}
                          {row.refund ? (
                            <CheckCircleIcon size={18} weight="fill" className="shrink-0 text-positive" aria-hidden />
                          ) : (
                            <MinusCircleIcon size={18} className="shrink-0 text-muted-foreground" aria-hidden />
                          )}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* Full policy */}
          <div className="mt-16 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
            <nav aria-label="On this page" className="hidden lg:block">
              <div className="sticky top-8">
                <p className="text-small font-medium text-muted-foreground">On this page</p>
                <ol className="mt-3 flex flex-col border-l border-border">
                  {policy.sections.map((s, i) => (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        aria-current={active === s.id ? 'location' : undefined}
                        className={`-ml-px block border-l-2 py-1.5 pl-4 text-small transition-colors duration-200 ${
                          active === s.id ? 'border-sky text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {i + 1}. {s.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            </nav>

            <div className="flex max-w-[68ch] flex-col gap-12">
              {policy.sections.map((s, i) => (
                <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-8">
                  <h2 id={`${s.id}-title`} className="flex gap-3 text-h3 font-normal text-foreground">
                    <span className="text-link">{i + 1}.</span>
                    {s.title}
                  </h2>
                  <div className="mt-4 flex flex-col gap-4 text-body text-muted-foreground">
                    {s.blocks.map((block, n) => (
                      <Block key={n} block={block} />
                    ))}
                  </div>
                </section>
              ))}

              {/* Contact */}
              <aside className="flex flex-col gap-5 rounded-card bg-card p-6 ring-1 ring-foreground/10 sm:flex-row sm:items-center sm:justify-between md:p-8">
                <div>
                  <h2 className="text-h3 font-normal text-foreground">{policy.contact.title}</h2>
                  <p className="mt-1 text-body text-muted-foreground">{policy.contact.body}</p>
                </div>
                <RaisedButton href={HELP_HREF} className="shrink-0" iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
                  {policy.contact.action}
                </RaisedButton>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
