import AppShell from '@/components/app/AppShell'
import EmptyArt from '@/components/app/EmptyArt'

/** A dashboard section whose screen isn't built yet: the shell, its title and nothing else. */
export default function AppSectionPage({ title }: { title: string }) {
  return (
    <AppShell>
      <h1 className="text-[28px] font-normal">{title}</h1>
      <div className="mt-16 flex flex-col items-center text-center">
        <EmptyArt className="max-w-[200px]" />
        <p className="mt-6 text-[15px] text-muted-foreground">Nothing here yet.</p>
      </div>
    </AppShell>
  )
}
