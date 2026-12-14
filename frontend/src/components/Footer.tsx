import {
  ArrowUpIcon,
  FacebookLogoIcon,
  InstagramLogoIcon,
  LinkedinLogoIcon,
  TiktokLogoIcon,
  XLogoIcon,
  type Icon,
} from '@phosphor-icons/react'
import wordmark from '@/assets/logo/wordmark-white-large.webp'
import Wordmark from '@/components/Wordmark'
import { ROUTES } from '@/lib/routes'
import { SECTIONS, sectionHref } from '@/lib/sections'

// Copy: docs/design/copy/public/11-footer.md

type FooterLink = { label: string; href: string }

// In-page links are written as hashes; `base` points them home from other pages (as in Header).
const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Explore',
    links: [
      { label: 'How it works', href: sectionHref(SECTIONS.howItWorks) },
      { label: 'Verification', href: sectionHref(SECTIONS.verification) },
      { label: 'Pricing', href: sectionHref(SECTIONS.pricing) },
      { label: 'For practitioners', href: sectionHref(SECTIONS.forPractitioners) },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Help and support', href: sectionHref(SECTIONS.faq) },
      { label: 'Crisis help', href: '#crisis' },
    ],
  },
  {
    // Privacy policy and Terms of service join this list once their pages exist (copy notes).
    title: 'Policies',
    links: [{ label: 'Refund policy', href: ROUTES.refunds }],
  },
]

// Placeholder profiles: real links come later (owner, 2026-12-11).
const SOCIAL_PLACEHOLDER = '#'
const socials: { label: string; icon: Icon; href: string }[] = [
  { label: 'Instagram', icon: InstagramLogoIcon, href: SOCIAL_PLACEHOLDER },
  { label: 'X', icon: XLogoIcon, href: SOCIAL_PLACEHOLDER },
  { label: 'Facebook', icon: FacebookLogoIcon, href: SOCIAL_PLACEHOLDER },
  { label: 'LinkedIn', icon: LinkedinLogoIcon, href: SOCIAL_PLACEHOLDER },
  { label: 'TikTok', icon: TiktokLogoIcon, href: SOCIAL_PLACEHOLDER },
]

// Wellora is run by the Slum and Rural Health Initiative (PRD overview). Text credit only until SRHIN approves logo use.
const SRHIN = { name: 'SRHIN', full: 'Slum and Rural Health Initiative', href: 'https://srhin.org/' }

const link = 'rounded-[4px] text-[15px] text-muted-foreground transition-colors duration-150 hover:text-foreground'

/*
 * Footer (owner's reference): an ink-card panel inset from the page edges. Top: what Wellora is,
 * social icons under it, then link columns. Bottom: the large wordmark on the left; Back to top, copyright
 * and the SRHIN credit on the right.
 */
export default function Footer({ base = '' }: { base?: string }) {
  const resolve = (href: string) => (href.startsWith('#') ? `${base}${href}` : href)

  return (
    <footer className="bg-background px-3 pb-3 md:px-5 md:pb-5">
      <div className="mx-auto max-w-[1400px] rounded-block bg-card px-6 pb-8 pt-12 ring-1 ring-foreground/10 md:px-12 md:pb-10 md:pt-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
          {/* About */}
          <div className="max-w-[440px]">
            <p className="text-body text-foreground">
              Wellora connects you with verified psychologists and occupational therapists in Nigeria.
            </p>
            <div className="mt-8">
              <h2 className="text-caption font-medium uppercase tracking-[0.12em] text-muted-foreground/80">Follow us</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {socials.map(({ label, icon: SocialIcon, href }) => (
                  <li key={label}>
                    <a
                      href={href}
                      aria-label={`Wellora on ${label}`}
                      className="grid size-9 place-items-center rounded-full text-muted-foreground ring-1 ring-foreground/20 transition-colors duration-150 hover:text-foreground hover:ring-foreground/50"
                    >
                      <SocialIcon size={17} aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Link columns */}
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {columns.map(col => (
              <div key={col.title}>
                <h2 className="text-caption font-medium uppercase tracking-[0.12em] text-muted-foreground/80">{col.title}</h2>
                <ul className="mt-4 flex flex-col gap-2.5">
                  {col.links.map(l => (
                    <li key={l.label}>
                      <a href={resolve(l.href)} className={link}>
                        {l.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Wordmark, copyright */}
        <div className="mt-16 flex flex-col gap-8 border-t border-border pt-10 md:mt-24 md:flex-row md:items-end md:justify-between">
          <a href={resolve(sectionHref(SECTIONS.top))} aria-label="Wellora home" className="block w-full max-w-[460px] rounded-btn md:w-[42%]">
            <Wordmark src={wordmark} width={1123} height={241} lazy className="w-full" />
          </a>
          <div className="flex flex-col items-start gap-3 md:items-end">
            <a href={resolve(sectionHref(SECTIONS.top))} className={`${link} group order-last inline-flex items-center gap-1.5 whitespace-nowrap md:order-none`}>
              Back to top
              <ArrowUpIcon size={14} weight="bold" aria-hidden className="transition-transform duration-[180ms] ease-out group-hover:-translate-y-0.5" />
            </a>
            <p className="text-small text-muted-foreground">
              © {new Date().getFullYear()} Wellora · Built by{' '}
              <a href={SRHIN.href} title={SRHIN.full} target="_blank" rel="noreferrer" className="font-medium text-foreground hover:underline">
                {SRHIN.name}
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
