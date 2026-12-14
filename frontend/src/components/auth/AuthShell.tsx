import type { ReactNode } from 'react'
import SplitShell from '../SplitShell'
import AuthPanel from './AuthPanel'

/** The auth pages: the promise panel on the left, one centred form on the right. */
export default function AuthShell({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <SplitShell panel={<AuthPanel />}>
      <main className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">
        <div className="mb-8 text-center">
          <h1 className="text-[24px] font-normal leading-[1.2] text-foreground">{title}</h1>
          {lead && <p className="mt-1 text-[15px] text-muted-foreground">{lead}</p>}
        </div>
        {children}
      </main>
    </SplitShell>
  )
}
