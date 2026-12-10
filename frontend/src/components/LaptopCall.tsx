import { CheckIcon, MicrophoneIcon, PhoneDisconnectIcon, VideoCameraIcon } from '@phosphor-icons/react'

/*
 * A front-facing laptop showing a live video session. The person on screen is a generated photo
 * (fictional, not a real Wellora practitioner). The laptop and call controls are drawn in code so
 * they stay sharp and follow the tokens. Exposed to screen readers as one image.
 */

export default function LaptopCall({ photo }: { photo: string }) {
  return (
    <div
      role="img"
      aria-label="Example of a live video session on Wellora: a verified psychologist talking with a client on a laptop."
      className="w-full"
    >
      <div aria-hidden="true">
        {/* Lid */}
        <div className="relative mx-auto w-[88%] rounded-t-[18px] rounded-b-[6px] bg-ink p-[2.2%] ring-1 ring-on-ink/25 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
          <span className="absolute left-1/2 top-[0.9%] size-[5px] -translate-x-1/2 rounded-full bg-on-ink-line" />
          {/* Screen */}
          <div className="relative aspect-[16/10] overflow-hidden rounded-[6px] bg-muted">
            <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />

            {/* Live */}
            <span className="absolute left-[3%] top-[4%] flex items-center gap-1.5 rounded-full bg-ink/70 px-2.5 py-1 text-[11px] font-medium text-on-ink backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-lime" />
              Live
            </span>

            {/* Name */}
            <span className="absolute bottom-[4%] left-[3%] hidden items-center gap-1.5 sm:flex rounded-full bg-ink/70 px-2.5 py-1 text-[11px] font-medium text-on-ink backdrop-blur-sm">
              Dr Bello
              <span className="grid size-3 place-items-center rounded-full bg-accent text-white">
                <CheckIcon size={8} weight="bold" />
              </span>
            </span>

            {/* Self view, camera off */}
            <span className="absolute right-[3%] top-[4%] grid aspect-[4/3] w-[20%] place-items-center rounded-[6px] bg-ink/85 ring-1 ring-on-ink/20">
              <span className="grid size-7 place-items-center rounded-full bg-aqua text-[11px] font-medium text-ink">You</span>
            </span>

            {/* Controls */}
            <span className="absolute bottom-[4%] left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink/70 p-1 backdrop-blur-sm sm:gap-2 sm:p-1.5">
              <span className="grid size-6 place-items-center rounded-full sm:size-8 bg-on-ink/15 text-on-ink">
                <MicrophoneIcon size={15} />
              </span>
              <span className="grid size-6 place-items-center rounded-full sm:size-8 bg-on-ink/15 text-on-ink">
                <VideoCameraIcon size={15} />
              </span>
              <span className="grid size-6 place-items-center rounded-full sm:size-8 bg-[var(--status-danger)] text-white">
                <PhoneDisconnectIcon size={15} />
              </span>
            </span>
          </div>
        </div>
        {/* Base */}
        <div className="relative mx-auto h-[14px] w-full rounded-b-[14px] rounded-t-[3px] bg-on-ink-muted shadow-[0_10px_24px_rgba(0,0,0,0.35)]">
          <span className="absolute left-1/2 top-0 h-[5px] w-[14%] -translate-x-1/2 rounded-b-[6px] bg-on-ink-line/60" />
        </div>
      </div>
    </div>
  )
}
