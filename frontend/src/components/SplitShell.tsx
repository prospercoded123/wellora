import type { ReactNode } from 'react'
import CrisisButton from './CrisisButton'
import Logo from './Logo'

/*
 * Full-screen split: a side panel on the left (desktop only, the panel hides itself) and the task on
 * the right. Crisis help stays one tap away. The logo shows here on phones, in the panel on desktop.
 */
export default function SplitShell({ panel, children }: { panel: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:p-5">
      {panel}
      <div className="flex flex-col px-2 md:px-6">
        <div className="flex items-center gap-2 pt-1">
          <span className="lg:hidden">
            <Logo />
          </span>
          <CrisisButton className="ml-auto" />
        </div>
        {children}
      </div>
    </div>
  )
}
