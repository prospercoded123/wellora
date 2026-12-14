import type { ReactNode } from 'react'
import Footer from '../Footer'
import Header from '../Header'

/** Header, page body and footer: the frame of every page other than home. */
export default function PageShell({ children, footer = true }: { children: ReactNode; footer?: boolean }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="px-5 pt-5 md:px-10 md:pt-6">
        <div className="mx-auto max-w-[1120px]">
          <Header />
        </div>
      </div>
      <main>{children}</main>
      {footer && <Footer />}
    </div>
  )
}
