import type { Icon } from '@phosphor-icons/react'

export type IconItem = { icon: Icon; title: string; detail?: string }

/** Rows of short facts, each with an icon tile and split by thin lines. */
export default function IconList({ items }: { items: IconItem[] }) {
  return (
    <ul className="border-t border-border">
      {items.map(({ icon: ItemIcon, title, detail }) => (
        <li key={title} className="flex items-center gap-4 border-b border-border py-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-input bg-positive/10 text-positive">
            <ItemIcon size={22} aria-hidden />
          </span>
          <span className="flex flex-col">
            <span className="text-[17px] font-medium text-foreground">{title}</span>
            {detail && <span className="text-small text-muted-foreground">{detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}
