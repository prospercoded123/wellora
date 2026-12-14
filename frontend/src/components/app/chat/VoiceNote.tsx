import { useRef, useState } from 'react'
import { PauseIcon, PlayIcon } from '@phosphor-icons/react'
import { clock } from '@/lib/chat'

/** Play and pause with a progress line. The length comes from the message: recorded files often don't say. */
export default function VoiceNote({ url, seconds }: { url: string; seconds: number }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [at, setAt] = useState(0)
  const Icon = playing ? PauseIcon : PlayIcon

  return (
    <span className="flex w-52 max-w-full items-center gap-2">
      <button
        type="button"
        onClick={() => (playing ? audio.current?.pause() : void audio.current?.play())}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        className="grid size-8 shrink-0 place-items-center rounded-full bg-current/15"
      >
        <Icon size={14} weight="fill" aria-hidden />
      </button>
      <span aria-hidden className="h-1 flex-1 overflow-hidden rounded-full bg-current/25">
        <span className="block h-full bg-current" style={{ width: `${Math.min(100, (at / seconds) * 100)}%` }} />
      </span>
      <span className="text-caption tabular-nums">{clock(playing || at ? at : seconds)}</span>
      <audio
        ref={audio}
        src={url}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={e => setAt(e.currentTarget.currentTime)}
        onEnded={() => setAt(0)}
      />
    </span>
  )
}
