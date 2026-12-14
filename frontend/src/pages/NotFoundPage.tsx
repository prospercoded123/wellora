import { ArrowLeftIcon, HouseIcon } from '@phosphor-icons/react'
import blob from '@/assets/illustrations/not-found-blob.webp'
import PageShell from '@/components/page/PageShell'
import RaisedButton from '@/components/RaisedButton'
import { currentPath, isAppPath, ROUTES } from '@/lib/routes'

/** A rounded "4" drawn to match the weight of the ring between the two. */
function Four({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 204 280" className={className}>
      <path
        d="M136 254V26L26 190h152"
        fill="none"
        stroke="var(--block-sky)"
        strokeWidth="48"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** The "0", with our blob curled up inside and one arm over the rim. */
function Zero({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 240 280" className={className}>
      <ellipse cx="120" cy="140" rx="92" ry="112" fill="var(--hole)" stroke="var(--block-sky)" strokeWidth="48" />
      <image href={blob} x="56" y="70" width="146" height="166" />
    </svg>
  )
}

// Named effect: Meet in the middle (index.css). Copy: docs/design/copy/public/19-not-found.md
export default function NotFoundPage() {
  const homeHref = isAppPath(currentPath()) ? ROUTES.app : ROUTES.home
  // Opened straight from a link or a new tab, there is nothing to go back to.
  const goBack = () => (window.history.length > 1 ? window.history.back() : window.location.assign(homeHref))

  return (
    <PageShell footer={false}>
      <section className="overflow-x-clip px-5 py-16 text-center md:py-24">
        <div role="img" aria-label="404" className="mx-auto flex max-w-[560px] items-center gap-1 md:gap-3">
          <Four className="meet-left min-w-0 flex-[204]" />
          <Zero className="meet-middle min-w-0 flex-[240]" />
          <Four className="meet-right min-w-0 flex-[204]" />
        </div>
        <div className="meet-after">
          <h1 className="mt-10 text-h2 font-normal">We can't find that page</h1>
          <p className="mx-auto mt-3 max-w-[420px] text-muted-foreground">
            The link may be old or mistyped. Go back, or start again from home.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <RaisedButton tone="light" icon={<ArrowLeftIcon size={18} aria-hidden />} onClick={goBack}>
              Go back
            </RaisedButton>
            <RaisedButton href={homeHref} icon={<HouseIcon size={18} aria-hidden />}>
              Go home
            </RaisedButton>
          </div>
        </div>
      </section>
    </PageShell>
  )
}
