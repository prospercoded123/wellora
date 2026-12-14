import AppShell from '@/components/app/AppShell'
import ThemedIllustration from '@/components/ThemedIllustration'
import armchairsDark from '@/assets/illustrations/talking-armchairs-dark.webp'
import armchairsLight from '@/assets/illustrations/talking-armchairs.webp'

/** A dashboard section whose screen isn't built yet: the shell, its title and nothing else. */
export default function AppSectionPage({ title }: { title: string }) {
  return (
    <AppShell>
      <h1 className="text-[28px] font-normal">{title}</h1>
      <div className="mt-16 flex flex-col items-center text-center">
        <ThemedIllustration dark={armchairsDark} light={armchairsLight} alt="" width={700} height={500} className="h-auto w-full max-w-[280px]" />
        <p className="mt-6 text-[15px] text-muted-foreground">Nothing here yet.</p>
      </div>
    </AppShell>
  )
}
