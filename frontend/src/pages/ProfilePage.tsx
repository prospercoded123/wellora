import AppShell from '@/components/app/AppShell'
import ProfileView from '@/components/find/ProfileView'
import PageShell from '@/components/page/PageShell'
import type { Practitioner } from '@/lib/directory'
import { currentPath, isAppPath, ROUTES } from '@/lib/routes'

/** The profile, inside the dashboard or on the public site, by the address. */
export default function ProfilePage({ person }: { person: Practitioner }) {
  if (isAppPath(currentPath()))
    return (
      <AppShell>
        <ProfileView person={person} backHref={ROUTES.find} />
      </AppShell>
    )

  return (
    <PageShell>
      <div className="mx-auto max-w-[1120px] px-5 pb-16 pt-8 md:px-10 md:pb-24">
        <ProfileView person={person} backHref={ROUTES.practitioners} />
      </div>
    </PageShell>
  )
}
