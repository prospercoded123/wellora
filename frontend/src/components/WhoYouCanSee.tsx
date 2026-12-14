import { ArrowRightIcon } from '@phosphor-icons/react'
import GlowCard from './glow/GlowCard'

// Copy: docs/design/copy/public/05-services.md
// Job: help a first-timer pick between the two professions. Nothing else on the page does this.

type Profession = {
  title: string
  text: string
  link: { label: string; href: string }
}

const professions: Profession[] = [
  {
    title: 'Psychologist',
    text: "Talk through stress, low mood, worry, or something you can't quite name.",
    link: { label: 'Find a psychologist', href: '#find-psychologist' },
  },
  {
    title: 'Occupational therapist',
    text: 'Build the routines and skills that help you cope day to day.',
    link: { label: 'Find an occupational therapist', href: '#find-occupational-therapist' },
  },
]

export default function WhoYouCanSee() {
  return (
    <section id="who-to-see" aria-labelledby="who-title" className="overflow-x-clip bg-background px-5 py-16 md:px-10 md:py-24">
      <div className="mx-auto max-w-[1180px]">
        <h2 id="who-title" className="text-[30px] font-normal leading-[1.15] text-foreground md:text-[40px]">
          Not sure who to see?
        </h2>

        <ul className="mt-8 grid gap-5 md:mt-10 md:grid-cols-2 lg:gap-6">
          {professions.map(({ title, text, link }) => (
            <li key={title} className="flex">
              <GlowCard className="w-full">
                <div className="flex h-full flex-col p-6 md:p-8">
                  <h3 className="text-h3 font-medium text-foreground md:text-[22px]">{title}</h3>
                  <p className="mt-2 max-w-[44ch] text-body text-muted-foreground">{text}</p>
                  <a
                    href={link.href}
                    className="group mt-auto inline-flex items-center gap-1.5 pt-6 text-[15px] font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    {link.label}
                    <ArrowRightIcon
                      size={15}
                      weight="bold"
                      aria-hidden
                      className="transition-transform duration-[180ms] ease-out group-hover:translate-x-1"
                    />
                  </a>
                </div>
              </GlowCard>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
