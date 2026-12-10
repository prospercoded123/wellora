import { CheckIcon, PaperPlaneRightIcon, CaretLeftIcon, VideoCameraIcon, WarningCircleIcon } from '@phosphor-icons/react'

/*
 * A drawn phone showing an example private chat. Fictional names; built in code so it
 * stays sharp and follows the tokens. Exposed to screen readers as one image.
 */

type Msg = { from: 'them' | 'me'; text: string; time: string }

const messages: Msg[] = [
  { from: 'them', text: "Hi Tolu, I'm Dr Bello. I've seen your booking for Thursday.", time: '9:41 am' },
  { from: 'them', text: "Is there anything you'd like me to know before we meet?", time: '9:41 am' },
  { from: 'me', text: "Work has been a lot lately. I keep overthinking and I'm not sure where to start.", time: '9:44 am' },
  { from: 'them', text: "That's a fine place to start. We'll go at your pace.", time: '9:46 am' },
]

export default function PhoneChat() {
  return (
    <div
      role="img"
      aria-label="Example of a private chat on Wellora between a client and a verified psychologist, with their video session booked for Thursday."
      className="relative w-[280px] shrink-0 rounded-[44px] bg-ink p-[10px] ring-1 ring-on-ink/25 shadow-[0_20px_60px_rgba(0,0,0,0.45)]"
    >
      <div className="relative flex h-[540px] flex-col overflow-hidden rounded-[34px] bg-background" aria-hidden="true">
        {/* Status bar and island */}
        <div className="relative flex h-10 items-center justify-between px-6 text-[12px] font-medium text-ink">
          <span>9:41</span>
          <span className="absolute left-1/2 top-2 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-ink" />
          <span className="flex items-center gap-1">
            <span className="h-[9px] w-[16px] rounded-[3px] border border-ink p-px">
              <span className="block h-full w-3/4 rounded-[1px] bg-ink" />
            </span>
          </span>
        </div>

        {/* Chat header */}
        <div className="flex items-center gap-2 border-b border-border px-3 pb-3">
          <CaretLeftIcon size={18} className="text-ink" />
          <span className="grid size-9 place-items-center rounded-full bg-aqua text-[14px] font-medium text-ink">DB</span>
          <div className="min-w-0 leading-tight">
            <div className="text-[14px] font-medium text-ink">Dr Bello</div>
            <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <span className="grid size-3 place-items-center rounded-full bg-accent text-white">
                <CheckIcon size={8} weight="bold" />
              </span>
              Verified psychologist
            </div>
          </div>
          <VideoCameraIcon size={20} className="ml-auto text-brand" />
        </div>

        {/* Session card */}
        <div className="mx-3 mt-3 rounded-[14px] bg-brand-tint px-3 py-2">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-medium text-ink">Video session</span>
            <span className="flex items-center gap-1 text-accent">
              <span className="size-1.5 rounded-full bg-accent" />
              Confirmed
            </span>
          </div>
          <div className="text-[12px] text-muted-foreground">Thursday, 4:00 pm WAT</div>
        </div>

        {/* Messages */}
        <div className="flex flex-1 flex-col gap-2 overflow-hidden px-3 pt-3">
          {messages.map((m, i) => (
            <div
              key={i}
              className={[
                'max-w-[82%] rounded-[16px] px-3 py-2 text-[12.5px] leading-snug',
                m.from === 'me' ? 'self-end rounded-br-[6px] bg-brand text-brand-foreground' : 'self-start rounded-bl-[6px] bg-muted text-ink',
              ].join(' ')}
            >
              {m.text}
              <div className={['mt-0.5 text-[10px]', m.from === 'me' ? 'text-white/80' : 'text-subtle'].join(' ')}>{m.time}</div>
            </div>
          ))}
        </div>

        {/* Chat notice and input */}
        <div className="px-3 pb-4 pt-2">
          <div className="mb-2 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
            <WarningCircleIcon size={12} />
            This chat isn't for emergencies.
          </div>
          <div className="flex items-center gap-2 rounded-full border border-border py-1.5 pl-4 pr-1.5">
            <span className="flex-1 text-[12px] text-subtle">Type a message</span>
            <span className="grid size-7 place-items-center rounded-full bg-brand text-white">
              <PaperPlaneRightIcon size={14} />
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
