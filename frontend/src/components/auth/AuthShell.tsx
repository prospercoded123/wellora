import type { ReactNode } from 'react'
import { PhoneIcon } from '@phosphor-icons/react'
import Logo from '../Logo'
import AuthPanel from './AuthPanel'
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
          <a href={ROUTES.crisis} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-btn border border-foreground/40 px-3 text-[13.5px] font-medium text-foreground hover:bg-foreground/10">
            <PhoneIcon size={13} aria-hidden />
            Need help now?
          </a>
        </div>
        <main className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">
          <div className="mb-8 text-center">
            <h1 className="text-[24px] font-normal leading-[1.2] text-foreground">{title}</h1>
            {lead && <p className="mt-1 text-[15px] text-muted-foreground">{lead}</p>}
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}
