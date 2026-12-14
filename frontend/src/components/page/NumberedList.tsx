export type NumberedItem = { title: string; detail: string }

/** Steps or ranked factors, in order: a number, a short title and one or two lines. */
export default function NumberedList({ items }: { items: NumberedItem[] }) {
  return (
    <ol>
      {items.map((item, i) => (
        <li key={item.title} className="flex gap-4 border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0">
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground/10 text-[15px] font-medium text-foreground">
            {i + 1}
          </span>
          <span className="flex flex-col">
            <span className="text-[17px] font-medium text-foreground">{item.title}</span>
            <span className="mt-1 max-w-[56ch] text-body text-muted-foreground">{item.detail}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}
