import { ArrowRightIcon, ChatCircleDotsIcon, SlidersHorizontalIcon, StarFourIcon } from '@phosphor-icons/react'
import Dialog from './Dialog'
import { ASSISTANT } from '@/data/appNav'
import { ROUTES } from '@/lib/routes'

const starts = [
  { icon: SlidersHorizontalIcon, label: 'Answer a few questions', href: ROUTES.start },
  { icon: ChatCircleDotsIcon, label: 'Browse practitioners', href: ROUTES.find },
]

/** Where the assistant starts. The chat itself is after the pilot (PRD), so it offers the two ways to a match. */
export default function AskDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title={`Ask ${ASSISTANT}`} onClose={onClose}>
      <div className="px-6 pb-6">
        <p className="mt-2 flex gap-2 text-[15px] text-muted-foreground">
          <StarFourIcon size={20} className="mt-0.5 shrink-0 text-link" aria-hidden />
          {ASSISTANT} helps you find someone to talk to. It doesn't diagnose or give advice.
        </p>
        <ul className="mt-5 flex flex-col gap-2">
          {starts.map(({ icon: StartIcon, label, href }) => (
            <li key={label}>
              <a href={href} className="group flex items-center gap-3 rounded-input border border-border px-4 py-3 text-[15px] font-medium hover:border-foreground/40">
                <StartIcon size={20} aria-hidden />
                <span className="flex-1">{label}</span>
                <ArrowRightIcon size={16} aria-hidden className="transition-transform duration-[180ms] group-hover:translate-x-1" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  )
}
