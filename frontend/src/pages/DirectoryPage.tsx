import FindPractitioners from '@/components/find/FindPractitioners'
import PageShell from '@/components/page/PageShell'

/** The same directory, open to everyone at /practitioners. */
export default function DirectoryPage() {
  return (
    <PageShell>
      <div className="mx-auto max-w-[1120px] px-5 pb-16 pt-10 md:px-10 md:pb-24 md:pt-14">
        <FindPractitioners title="Find a practitioner" />
      </div>
    </PageShell>
  )
}
