import type { ReactNode } from 'react'
import { PhoneIcon } from '@phosphor-icons/react'
import Logo from '../Logo'
import ThemeToggle from '../ThemeToggle'
import AuthPanel from './AuthPanel'
import PractitionerCount from './PractitionerCount'
import { ROUTES } from '@/lib/routes'

/** Full-screen split: the panel on the left, one centred form on the right. Crisis help stays one tap away. */
export default function AuthShell({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:p-5">
      <AuthPanel />
      <div className="flex flex-col px-2 md:px-6">
        <div className="flex items-center gap-2 pt-1">
          <span className="lg:hidden">
            <Logo />
          </span>
          <span className="ml-auto">
            <ThemeToggle />
          </span>
          <a href={ROUTES.crisis} className="inline-flex h-9 items-center gap-1.5 rounded-btn border border-foreground/40 px-3 text-[13.5px] font-medium text-foreground hover:bg-foreground/10">
            <PhoneIcon size={13} aria-hidden />
            Need help now?
          </a>
        </div>
        <main className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">
          <div className="mb-8 text-center">
            <h1 className="text-[28px] font-normal leading-[1.15] text-foreground md:text-[32px]">{title}</h1>
            {lead && <p className="mt-2 text-body text-muted-foreground">{lead}</p>}
          </div>
          {children}
          <PractitionerCount className="mt-10 lg:hidden" />
        </main>
      </div>
    </div>
  )
}
