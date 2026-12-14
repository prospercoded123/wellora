import { samplePractitioners } from '@/data/samplePractitioners'

// TODO: make both dynamic. The count and faces are placeholders (owner, 2026-12-14); the people are made up.
const PRACTITIONER_COUNT = '10+'
const faces = samplePractitioners.slice(0, 3)

export default function PractitionerCount({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-4 rounded-tile border border-border bg-background/60 px-4 py-3 ${className}`}>
      <div className="flex shrink-0 -space-x-3" aria-hidden="true">
        {faces.map(p => (
          <img key={p.name} src={p.photo} alt="" className="size-10 rounded-full object-cover object-top ring-2 ring-background" />
        ))}
      </div>
      <p className="text-small font-medium text-foreground">{PRACTITIONER_COUNT} practitioners across all your needs</p>
    </div>
  )
}
