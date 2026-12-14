type RangeSliderProps = {
  label: string
  min: number
  max: number
  step: number
  value: [number, number]
  onChange: (value: [number, number]) => void
  /** How a value reads, such as "₦12,000" or "9:00 am". */
  format: (value: number) => string
}

/** Two handles on one track: the lowest and highest the reader will take. The handles can't cross. */
export default function RangeSlider({ label, min, max, step, value: [low, high], onChange, format }: RangeSliderProps) {
  const percent = (v: number) => ((v - min) / (max - min)) * 100
  const handle = { min, max, step, className: 'range-handle' }

  return (
    <fieldset>
      <legend className="text-small font-medium">{label}</legend>
      <p className="mt-1 text-[15px]">
        {format(low)} - {format(high)}
      </p>
      <div className="relative mt-2 h-7">
        <span aria-hidden className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-foreground/10" />
        <span aria-hidden className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-link" style={{ left: `${percent(low)}%`, right: `${100 - percent(high)}%` }} />
        <input {...handle} type="range" aria-label={`${label}, from`} aria-valuetext={format(low)} value={low} onChange={e => onChange([Math.min(+e.target.value, high - step), high])} />
        <input {...handle} type="range" aria-label={`${label}, to`} aria-valuetext={format(high)} value={high} onChange={e => onChange([low, Math.max(+e.target.value, low + step)])} />
      </div>
    </fieldset>
  )
}
