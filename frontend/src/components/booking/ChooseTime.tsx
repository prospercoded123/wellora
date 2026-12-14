import { useState } from 'react'
import { ArrowRightIcon, GlobeHemisphereEastIcon } from '@phosphor-icons/react'
import RaisedButton from '../RaisedButton'
import { dayNumber, longDay, time, TIME_ZONE_LABEL } from '@/lib/dates'
import type { Practitioner, ServiceOffer } from '@/lib/directory'
import { naira } from '@/lib/format'
import { SERVICE_NAMES } from '@/lib/services'
import { openSlots } from '@/lib/slots'

// Copy: docs/design/copy/client/04-booking-payment.md. Day tiles and pills follow how-it-works/BookScene.

const picked = 'bg-brand text-brand-foreground ring-brand'
const unpicked = 'bg-foreground/[0.04] ring-foreground/10 enabled:hover:ring-foreground/30'
const weekday = (day: string) => longDay(day).slice(0, 3)

type ChooseTimeProps = {
  person: Practitioner
  offer: ServiceOffer
  onOffer: (offer: ServiceOffer) => void
  startsAt: Date | null
  onPick: (startsAt: Date) => void
  onNext: () => void
}

/** Step 1: which service, which day, what time. */
export default function ChooseTime({ person, offer, onOffer, startsAt, onPick, onNext }: ChooseTimeProps) {
  const days = openSlots(person)
  const [day, setDay] = useState(() => (days.find(d => d.times.some(t => t.getTime() === startsAt?.getTime())) ?? days.find(d => d.times.length))?.day)
  const current = days.find(d => d.day === day)

  return (
    <div className="flex flex-col gap-5">
      {person.services.length > 1 && (
        <fieldset className="min-w-0">
          <legend className="mb-2 text-small font-medium">Service</legend>
          <div className="grid grid-cols-2 gap-1.5">
            {person.services.map(service => (
              <button
                key={service.type}
                type="button"
                aria-pressed={service.type === offer.type}
                onClick={() => onOffer(service)}
                className={`rounded-input px-3 py-2 text-left text-small font-medium ring-1 ${service.type === offer.type ? picked : unpicked}`}
              >
                {SERVICE_NAMES[service.type]}
                <span className="block font-normal opacity-80">{naira(service.feeKobo / 100)}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="min-w-0">
        <legend className="mb-2 text-small font-medium">Day</legend>
        <div className="flex snap-x gap-1.5 overflow-x-auto p-0.5 [scrollbar-width:thin]">
          {days.map(d => (
            <button
              key={d.day}
              type="button"
              aria-pressed={d.day === day}
              aria-label={longDay(d.day)}
              disabled={!d.times.length}
              onClick={() => setDay(d.day)}
              className={`flex w-14 shrink-0 snap-start flex-col items-center rounded-input py-1.5 leading-tight ring-1 disabled:opacity-35 ${d.day === day ? picked : unpicked}`}
            >
              <span className="text-[11px]">{weekday(d.day)}</span>
              <span className="text-[17px] font-medium">{dayNumber(d.day)}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className="mb-2 text-small font-medium">Time</legend>
        <div key={day} className="step-swap grid grid-cols-3 gap-1.5">
          {current?.times.map(slot => (
            <button
              key={slot.getTime()}
              type="button"
              aria-pressed={slot.getTime() === startsAt?.getTime()}
              onClick={() => onPick(slot)}
              className={`rounded-btn py-2 text-small font-medium ring-1 ${slot.getTime() === startsAt?.getTime() ? picked : unpicked}`}
            >
              {time(slot)}
            </button>
          ))}
        </div>
        {!current && <p className="text-small text-muted-foreground">No free times in the next two weeks.</p>}
        <p className="mt-2 flex items-center gap-1 text-caption text-muted-foreground">
          <GlobeHemisphereEastIcon size={14} aria-hidden />
          Times in your timezone ({TIME_ZONE_LABEL}, Lagos)
        </p>
      </fieldset>

      <RaisedButton disabled={!startsAt} onClick={onNext} className="w-full justify-center disabled:opacity-50" iconEnd={<ArrowRightIcon size={16} weight="bold" aria-hidden />}>
        Review booking
      </RaisedButton>
    </div>
  )
}
