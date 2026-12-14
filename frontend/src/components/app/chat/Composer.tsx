import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { MicrophoneIcon, PaperPlaneRightIcon, StopIcon, TrashIcon } from '@phosphor-icons/react'
import VoiceNote from './VoiceNote'
import { clock, MAX_VOICE_SECONDS, MESSAGE_KIND, type MessageContent } from '@/lib/chat'
import { useVoiceRecorder } from '@/lib/useVoiceRecorder'

const round = 'grid size-10 shrink-0 place-items-center rounded-full'
const quiet = `${round} text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground`
const send = `${round} raised text-brand-foreground disabled:opacity-45`

/** Write a message, or record a voice note and listen to it before sending. */
export default function Composer({ onSend }: { onSend: (content: MessageContent) => void }) {
  const [text, setText] = useState('')
  const { recording, seconds, levels, draft, error, start, stop, discard } = useVoiceRecorder()

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    if (draft) {
      onSend({ kind: MESSAGE_KIND.voice, ...draft })
      discard()
    } else if (text.trim()) {
      onSend({ kind: MESSAGE_KIND.text, body: text.trim() })
      setText('')
    }
  }

  // Enter sends; Shift and Enter starts a new line.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e)
  }

  return (
    <div className="p-3">
      {error && (
        <p role="alert" className="mb-2 text-small text-danger">
          {error}
        </p>
      )}
      <form onSubmit={submit} className="flex items-end gap-1 rounded-tile border border-border bg-background p-1.5 focus-within:border-link">
        {recording ? (
          <>
            <button type="button" onClick={discard} aria-label="Delete recording" className={quiet}>
              <TrashIcon size={18} aria-hidden />
            </button>
            <p role="status" className="sr-only">
              Recording. It stops at {clock(MAX_VOICE_SECONDS)}.
            </p>
            <span className="flex h-10 items-center gap-2 pr-2 text-small tabular-nums">
              <span aria-hidden className="size-2.5 animate-pulse rounded-full bg-danger" />
              {clock(seconds)}
              <span className="whitespace-nowrap text-muted-foreground">/ {clock(MAX_VOICE_SECONDS)}</span>
            </span>
            {/* Loudness as you talk: the newest bar comes in on the right and older ones move left */}
            <span aria-hidden className="flex h-10 min-w-0 flex-1 items-center justify-end gap-[3px] overflow-hidden">
              {levels.map((level, i) => (
                <span key={i} className="w-[3px] shrink-0 rounded-full bg-link transition-[height] duration-75" style={{ height: `${4 + level * 28}px` }} />
              ))}
            </span>
            <button type="button" onClick={stop} aria-label="Stop recording" className={send}>
              <StopIcon size={16} weight="fill" aria-hidden />
            </button>
          </>
        ) : draft ? (
          <>
            <button type="button" onClick={discard} aria-label="Delete recording" className={quiet}>
              <TrashIcon size={18} aria-hidden />
            </button>
            <span className="flex h-10 flex-1 items-center">
              <VoiceNote url={draft.audioUrl} seconds={draft.audioSeconds} />
            </span>
            <button type="submit" aria-label="Send voice note" className={send}>
              <PaperPlaneRightIcon size={18} weight="fill" aria-hidden />
            </button>
          </>
        ) : (
          <>
            <textarea
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              aria-label="Write a message"
              placeholder="Write a message"
              className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-3 py-2 text-[15px] outline-none [field-sizing:content] placeholder:text-subtle"
            />
            <button type="button" onClick={start} aria-label="Record a voice note" className={quiet}>
              <MicrophoneIcon size={20} aria-hidden />
            </button>
            <button type="submit" disabled={!text.trim()} aria-label="Send" className={send}>
              <PaperPlaneRightIcon size={18} weight="fill" aria-hidden />
            </button>
          </>
        )}
      </form>
    </div>
  )
}
