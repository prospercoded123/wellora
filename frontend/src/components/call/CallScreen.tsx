import type { ReactNode } from 'react'
import { CheckIcon, MicrophoneIcon, PhoneDisconnectIcon, VideoCameraIcon } from '@phosphor-icons/react'

/*
 * A live video session screen: the practitioner full frame, Live and name tags, the client's
 * self view (camera off) and the call controls. Drawn in code so it stays sharp and follows the
 * tokens. Shared by the hero laptop and the How it works demo. Decorative: callers label it.
 */

type CallScreenProps = {
  photo: string
  name: string
  /** Shown in the Live tag, for example 00:12. */
  timer?: string
  /** Practitioner is talking: their name tag shows moving sound bars. */
  speaking?: boolean
  className?: string
  /** Overlays inside the screen, such as a message toast. */
  children?: ReactNode
}

const tag = 'flex items-center gap-1.5 rounded-full bg-mock-surface/70 px-2.5 py-1 text-[11px] font-medium text-mock-text backdrop-blur-sm'

export default function CallScreen({ photo, name, timer, speaking = false, className = '', children }: CallScreenProps) {
  return (
    <div className={`relative overflow-hidden bg-muted ${className}`}>
      <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />

      {/* Live */}
      <span className={`absolute left-[3%] top-[4%] ${tag}`}>
        <span className="size-1.5 rounded-full bg-mock-positive" />
        Live
        {timer && <span className="tabular-nums text-mock-muted">{timer}</span>}
      </span>

      {/* Name */}
      <span className={`absolute left-[3%] top-[14%] hidden sm:flex ${tag}`}>
        {name}
        <span className="grid size-3 place-items-center rounded-full bg-accent text-white">
          <CheckIcon size={8} weight="bold" />
        </span>
        {speaking && (
          <span className="flex h-2.5 items-end gap-[2px]">
            {[0, 1, 2].map(i => (
              <span key={i} className="sound-bar w-[2px] rounded-full bg-mock-positive" style={{ animationDelay: `${i * 120}ms` }} />
            ))}
          </span>
        )}
      </span>

      {/* Self view, camera off */}
      <span className="absolute right-[3%] top-[4%] grid aspect-[4/3] w-[20%] place-items-center rounded-[6px] bg-mock-surface/85 ring-1 ring-mock-text/20">
        <span className="grid size-7 place-items-center rounded-full bg-aqua text-[11px] font-medium text-ink">You</span>
      </span>

      {/* Controls */}
      <span className="absolute bottom-[4%] left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-mock-surface/70 p-1 backdrop-blur-sm sm:gap-2 sm:p-1.5">
        <span className="grid size-6 place-items-center rounded-full bg-mock-text/15 text-mock-text sm:size-8">
          <MicrophoneIcon size={15} />
        </span>
        <span className="grid size-6 place-items-center rounded-full bg-mock-text/15 text-mock-text sm:size-8">
          <VideoCameraIcon size={15} />
        </span>
        <span className="grid size-6 place-items-center rounded-full bg-[var(--status-danger)] text-white sm:size-8">
          <PhoneDisconnectIcon size={15} />
        </span>
      </span>

      {children}
    </div>
  )
}
