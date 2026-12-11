import CallScreen from './call/CallScreen'

/*
 * A front-facing laptop showing a live video session. The person on screen is a generated photo
 * (fictional, not a real Wellora practitioner). The laptop is drawn in code so it stays sharp and
 * follows the tokens. Exposed to screen readers as one image.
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
        <div className="relative mx-auto w-[90%] rounded-t-[18px] rounded-b-[6px] bg-ink p-[2.2%] ring-1 ring-on-ink/25 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
          <span className="absolute left-1/2 top-[0.9%] size-[5px] -translate-x-1/2 rounded-full bg-on-ink-line" />
          <CallScreen photo={photo} name="Dr Bello" className="aspect-[16/10] rounded-[6px]" />
        </div>
        {/* Base */}
        <div className="relative mx-auto h-[14px] w-full rounded-b-[14px] rounded-t-[3px] bg-on-ink-muted shadow-[0_10px_24px_rgba(0,0,0,0.35)]">
          <span className="absolute left-1/2 top-0 h-[5px] w-[14%] -translate-x-1/2 rounded-b-[6px] bg-on-ink-line/60" />
        </div>
      </div>
    </div>
  )
}
