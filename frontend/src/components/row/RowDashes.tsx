type RowDashesProps = {
  /** One name per card, in order, for the dash labels. */
  labels: string[]
  stops: number
  index: number
  onPick: (index: number) => void
}

/** One dash per scroll stop of a card row; the current one is long. */
export default function RowDashes({ labels, stops, index, onPick }: RowDashesProps) {
  return (
    <div className="flex items-center gap-1">
      {labels.slice(0, stops).map((label, i) => (
        <button key={label} type="button" onClick={() => onPick(i)} aria-label={`Show ${label}`} aria-current={i === index} className="group py-3">
          <span
            className={`block h-1 rounded-btn transition-all duration-300 ease-out ${
              i === index ? 'w-8 bg-foreground' : 'w-4 bg-border group-hover:bg-on-ink-muted'
            }`}
          />
        </button>
      ))}
    </div>
  )
}
