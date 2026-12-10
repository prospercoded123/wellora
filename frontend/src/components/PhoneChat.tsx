import {
  CaretLeftIcon,
  CellSignalFullIcon,
  CheckIcon,
  ChecksIcon,
  MicrophoneIcon,
  PaperPlaneRightIcon,
  PlusIcon,
  VideoCameraIcon,
  WarningCircleIcon,
  WifiHighIcon,
} from '@phosphor-icons/react'

/*
 * A drawn phone showing an example private chat, in a dark app theme to sit on the dark hero.
 * Fictional people; the avatar reuses the generated practitioner photo from the laptop.
 * Built in code so it stays sharp and follows the tokens. Exposed to screen readers as one image.
 */

type Msg = { from: 'them' | 'me'; text: string; time: string }

const messages: Msg[] = [
  { from: 'them', text: "Hi Tolu, I'm Dr Bello. I've seen your booking for Thursday.", time: '9:41' },
  { from: 'them', text: "Is there anything you'd like me to know before we meet?", time: '9:41' },
  { from: 'me', text: "Work has been a lot lately. I keep overthinking and I'm not sure where to start.", time: '9:44' },
  { from: 'them', text: "That's a fine place to start. We'll go at your pace.", time: '9:46' },
]

export default function PhoneChat({ avatar }: { avatar: string }) {
  return (
    <div
      role="img"
      aria-label="Example of a private chat on Wellora between a client and a verified psychologist, with their video session booked for Thursday."
      className="relative w-[290px] shrink-0"
    >
      <div aria-hidden="true">
        {/* Side buttons */}
        <span className="absolute -left-[3px] top-[110px] h-7 w-[3px] rounded-l-sm bg-on-ink-line" />
        <span className="absolute -left-[3px] top-[150px] h-12 w-[3px] rounded-l-sm bg-on-ink-line" />
        <span className="absolute -left-[3px] top-[206px] h-12 w-[3px] rounded-l-sm bg-on-ink-line" />
        <span className="absolute -right-[3px] top-[170px] h-16 w-[3px] rounded-r-sm bg-on-ink-line" />

        {/* Titanium frame and black bezel */}
        <div className="rounded-[48px] bg-on-ink-line p-[3px] shadow-[0_30px_70px_rgba(0,0,0,0.55)]">
          <div className="rounded-[45px] bg-black p-[9px]">
            <div className="relative flex h-[580px] flex-col overflow-hidden rounded-[37px] bg-ink text-on-ink">
              {/* Status bar */}
              <div className="relative flex h-11 shrink-0 items-center justify-between px-7 text-[13px] font-medium">
                <span>9:41</span>
                <span className="absolute left-1/2 top-2.5 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
                <span className="flex items-center gap-1">
                  <CellSignalFullIcon size={13} weight="fill" />
                  <WifiHighIcon size={13} weight="bold" />
                  <span className="ml-0.5 h-[10px] w-[20px] rounded-[3px] border border-on-ink/70 p-[1.5px]">
                    <span className="block h-full w-4/5 rounded-[1px] bg-on-ink" />
                  </span>
                </span>
              </div>

              {/* Chat header */}
              <div className="flex shrink-0 items-center gap-2.5 border-b border-on-ink/10 px-3 pb-3 pt-1">
                <CaretLeftIcon size={20} className="text-sky" />
                <span className="relative">
                  <img src={avatar} alt="" className="size-10 rounded-full object-cover object-[50%_18%]" />
                  <span className="absolute bottom-0 right-0 size-2.5 rounded-full bg-lime ring-2 ring-ink" />
                </span>
                <div className="min-w-0 leading-tight">
                  <div className="text-[15px] font-medium">Dr Bello</div>
                  <div className="mt-0.5 flex items-center gap-1 whitespace-nowrap text-[11px] text-on-ink-muted">
                    <span className="grid size-3 place-items-center rounded-full bg-accent text-white">
                      <CheckIcon size={8} weight="bold" />
                    </span>
                    Verified
                  </div>
                </div>
                <VideoCameraIcon size={20} className="ml-auto shrink-0 text-sky" />
              </div>

              {/* Session card */}
              <div className="mx-3 mt-3 flex shrink-0 items-center gap-3 rounded-[16px] bg-on-ink/[0.07] p-2.5 ring-1 ring-on-ink/10">
                <span className="grid size-9 place-items-center rounded-[12px] bg-brand text-white">
                  <VideoCameraIcon size={18} />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="font-medium">Video session</span>
                    <span className="flex items-center gap-1 text-[11px] text-lime">
                      <span className="size-1.5 rounded-full bg-lime" />
                      Confirmed
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-on-ink-muted">Thursday, 4:00 pm WAT</div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex flex-1 flex-col justify-end gap-1.5 overflow-hidden px-3 pb-2 pt-3">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={[
                      'max-w-[80%] px-3 py-2 text-[12.5px] leading-snug',
                      m.from === 'me'
                        ? 'self-end rounded-[18px] rounded-br-[6px] bg-brand text-brand-foreground'
                        : 'self-start rounded-[18px] rounded-bl-[6px] bg-on-ink/[0.09] text-on-ink',
                    ].join(' ')}
                  >
                    {m.text}
                    <span
                      className={[
                        'ml-2 inline-flex translate-y-[2px] items-center gap-0.5 text-[10px]',
                        m.from === 'me' ? 'text-white/75' : 'text-on-ink-muted',
                      ].join(' ')}
                    >
                      {m.time}
                      {m.from === 'me' && <ChecksIcon size={12} className="text-aqua" />}
                    </span>
                  </div>
                ))}
              </div>

              {/* Notice and input */}
              <div className="shrink-0 px-3 pb-2">
                <div className="mb-2 flex items-center justify-center gap-1.5 text-[10.5px] text-on-ink-muted">
                  <WarningCircleIcon size={12} />
                  This chat isn't for emergencies.
                </div>
                <div className="flex items-center gap-2">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-on-ink/[0.09] text-on-ink-muted">
                    <PlusIcon size={15} />
                  </span>
                  <div className="flex flex-1 items-center rounded-full bg-on-ink/[0.09] py-2 pl-3.5 pr-2 ring-1 ring-on-ink/10">
                    <span className="flex-1 text-[12px] text-on-ink-muted">Type a message</span>
                    <MicrophoneIcon size={15} className="text-on-ink-muted" />
                  </div>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-white">
                    <PaperPlaneRightIcon size={14} />
                  </span>
                </div>
              </div>
              {/* Home indicator */}
              <span className="mx-auto mb-2 mt-1 h-[4px] w-[110px] shrink-0 rounded-full bg-on-ink/70" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
