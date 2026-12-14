import { ChatCircleDotsIcon, CircleNotchIcon, MicrophoneIcon, MicrophoneSlashIcon, VideoCameraSlashIcon } from '@phosphor-icons/react'
import CallScreen from '../call/CallScreen'
import DemoScene from '../demo/DemoScene'
import { useDemo } from '../demo/useDemo'
import type { SceneProps } from './types'
import callPhoto from '@/assets/photos/practitioner-call.webp'
import { jitter } from '@/lib/motion'

/*
 * Step 4, Meet on video. The visitor turns their mic on, leaves the camera off, joins, and the
 * session goes live: the practitioner talks, then sends a message in the private chat.
 */

// Same generated photo and name as the hero laptop call: a practitioner mid-sentence (owner, 2026-12-11).
const practitioner = { name: 'Dr Bello', photo: callPhoto }

type Join = 'lobby' | 'connecting' | 'live'

type State = {
  mic: boolean
  join: Join
  pressed: boolean // Join session held down
  seconds: number // call timer
  speaking: boolean
  message: boolean
}

const start: State = { mic: false, join: 'lobby', pressed: false, seconds: 0, speaking: false, message: false }
const end: State = { ...start, mic: true, join: 'live', seconds: 12 * 60 + 4, message: true }

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function MeetScene({ active, className, onDone }: SceneProps) {
  const demo = useDemo(active, start, end, async ({ set, wait, signal, cursor }) => {
    await wait(600)
    await cursor.click('mic', signal)
    set({ mic: true })
    await wait(jitter(500, 700))
    await cursor.click('join', signal)
    set({ pressed: true })
    await wait(140)
    set({ pressed: false, join: 'connecting' })
    cursor.hide()
    await wait(1200)
    set({ join: 'live' })
    for (let s = 1; s <= 9; s++) {
      await wait(1000)
      set({ seconds: s, speaking: s >= 2 && s <= 6, message: s >= 7 })
    }
  }, onDone)
  const { state } = demo

  return (
    <DemoScene
      demo={demo}
      screen={state.join === 'live' ? 'Session' : 'Join your session'}
      label={`Example: you turn your microphone on, keep your camera off and join. The video session with ${practitioner.name} starts, and they send you a message in the private chat.`}
      className={className}
    >
      {state.join === 'live' ? (
        <CallScreen
          photo={practitioner.photo}
          name={practitioner.name}
          timer={clock(state.seconds)}
          speaking={state.speaking}
          className="h-full"
        >
          {state.message && (
            <div className="pop-in absolute inset-x-[4%] bottom-[19%] flex items-start gap-2 rounded-[14px] bg-mock-surface/85 p-2.5 ring-1 ring-mock-text/15 backdrop-blur-sm sm:right-auto sm:w-[46%]">
              <ChatCircleDotsIcon size={18} className="mt-0.5 shrink-0 text-mock-accent" />
              <div className="min-w-0 leading-snug">
                <div className="text-[11px] font-medium text-mock-text">{practitioner.name}</div>
                <div className="text-[11.5px] text-mock-muted">Here's the breathing exercise we just tried. Message me any time.</div>
              </div>
            </div>
          )}
        </CallScreen>
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
          {/* Self view, camera off */}
          <div className="grid aspect-[16/10] w-[62%] max-w-[260px] place-items-center rounded-[12px] bg-mock-card ring-1 ring-mock-text/10">
            <span className="grid size-11 place-items-center rounded-full bg-aqua text-[13px] font-medium text-ink">You</span>
          </div>
          <div className="flex gap-2">
            <span
              data-cursor="mic"
              className={`grid size-9 place-items-center rounded-full transition-colors duration-150 ${
                state.mic ? 'bg-mock-text/15 text-mock-text' : 'bg-[var(--status-danger)] text-white'
              }`}
            >
              {state.mic ? <MicrophoneIcon size={16} /> : <MicrophoneSlashIcon size={16} />}
            </span>
            <span className="grid size-9 place-items-center rounded-full bg-[var(--status-danger)] text-white">
              <VideoCameraSlashIcon size={16} />
            </span>
          </div>
          <div className="leading-snug">
            <div className="text-[13px] font-medium text-mock-text">Your session with {practitioner.name}</div>
            <div className="text-[11.5px] text-mock-muted">Today, 4:00 pm WAT. Camera off is fine.</div>
          </div>
          <span
            data-cursor="join"
            className={`flex h-10 items-center gap-1.5 rounded-btn bg-brand px-5 text-[13px] font-medium text-brand-foreground transition-[filter] duration-100 ${
              state.pressed ? 'brightness-90' : ''
            }`}
          >
            {state.join === 'connecting' && <CircleNotchIcon size={15} className="animate-spin" />}
            {state.join === 'connecting' ? 'Joining' : 'Join session'}
          </span>
        </div>
      )}
    </DemoScene>
  )
}
