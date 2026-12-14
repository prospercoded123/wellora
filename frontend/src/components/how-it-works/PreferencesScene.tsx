import { CheckIcon } from '@phosphor-icons/react'
import { ChatBubble, TypingDots, type ChatSide } from '../chat/ChatBubble'
import DemoScene from '../demo/DemoScene'
import { useDemo } from '../demo/useDemo'
import type { SceneProps } from './types'
import { jitter } from '@/lib/motion'

/*
 * Step 1, Tell us what you need. Wellora asks four short questions in a chat; the visitor taps
 * an answer for three and skips the budget one, then gets a match count.
 */

const SKIP = 'Skip'

type Question = { ask: string; options: string[]; pick: string; hesitate?: string }

const questions: Question[] = [
  { ask: "What's on your mind?", options: ['Stress', 'Overthinking', 'Sleep', 'Work', 'Grief'], pick: 'Overthinking', hesitate: 'Stress' },
  { ask: 'Which language feels easiest?', options: ['English', 'Pidgin', 'Yoruba', 'Igbo', 'Hausa'], pick: 'English' },
  { ask: 'When are you usually free?', options: ['Mornings', 'Weekday evenings', 'Weekends'], pick: 'Weekday evenings' },
  { ask: 'What can you spend per session?', options: ['Under ₦10,000', '₦10,000 to ₦20,000', 'Over ₦20,000'], pick: SKIP },
]

const MATCHES = '4 verified practitioners fit what you told us.'

const transcript: { from: ChatSide; text: string }[] = [
  ...questions.flatMap(q => [
    { from: 'them' as const, text: q.ask },
    { from: 'me' as const, text: q.pick === SKIP ? 'Skipped' : q.pick },
  ]),
  { from: 'them', text: MATCHES },
]

type State = {
  shown: number // transcript lines on screen
  typing: boolean
  asking: number | null // question whose answers are showing
  chosen: string | null // answer just tapped, lit before it sends
  answered: number // progress bar
}

const start: State = { shown: 0, typing: false, asking: null, chosen: null, answered: 0 }
const end: State = { shown: transcript.length, typing: false, asking: null, chosen: null, answered: questions.length }

const target = (i: number, option: string) => `q${i}-${option}`

export default function PreferencesScene({ active, className, onDone }: SceneProps) {
  const demo = useDemo(active, start, end, async ({ set, wait, signal, cursor }) => {
    let shown = 0
    const say = async (ms: number) => {
      set({ typing: true })
      await wait(ms)
      set({ typing: false, shown: ++shown })
    }

    await wait(500)
    for (const [i, q] of questions.entries()) {
      await say(jitter(600, 900))
      set({ asking: i })
      await wait(jitter(500, 750)) // reads the options
      if (q.hesitate) {
        await cursor.to(target(i, q.hesitate), signal)
        await wait(jitter(450, 650))
      }
      await cursor.click(target(i, q.pick), signal)
      set({ chosen: q.pick })
      await wait(260)
      set({ asking: null, chosen: null, shown: ++shown, answered: i + 1 })
      await wait(jitter(250, 400))
    }
    await say(1000)
    await cursor.to('matches', signal)
  }, onDone)
  const { state } = demo
  const askIndex = state.asking

  return (
    <DemoScene
      demo={demo}
      screen="Your preferences"
      label="Example: Wellora asks what's on your mind, your language, when you're free and your budget. You tap an answer or skip, then see how many verified practitioners fit."
      className={className}
    >
      <div className="flex h-full flex-col">
        {/* Progress */}
        <div className="flex shrink-0 gap-1 px-4 pt-3">
          {questions.map((q, i) => (
            <span key={q.ask} className="h-1 flex-1 overflow-hidden rounded-full bg-mock-text/10">
              <span
                className="block h-full rounded-full bg-mock-accent transition-[width] duration-500 ease-out"
                style={{ width: i < state.answered ? '100%' : '0%' }}
              />
            </span>
          ))}
        </div>

        {/* Conversation */}
        <div className="flex min-h-0 flex-1 flex-col justify-end gap-1.5 overflow-hidden px-4 pb-2 pt-3">
          {transcript.slice(0, state.shown).map((line, i) =>
            line.text === MATCHES ? (
              <div key={i} className="chat-bubble-in flex max-w-[85%] flex-col gap-2 self-start rounded-[18px] rounded-bl-[6px] bg-mock-text/[0.09] px-3 py-2.5 text-[12.5px] leading-snug text-mock-text">
                <span className="flex items-center gap-1.5">
                  <span className="grid size-4 place-items-center rounded-full bg-accent text-white">
                    <CheckIcon size={10} weight="bold" />
                  </span>
                  {line.text}
                </span>
                <span data-cursor="matches" className="raised w-fit rounded-btn px-3 py-1.5 text-[12px] font-medium text-brand-foreground">
                  See matches
                </span>
              </div>
            ) : (
              <ChatBubble key={i} from={line.from} className={line.text === 'Skipped' ? 'italic opacity-80' : ''}>
                {line.text}
              </ChatBubble>
            ),
          )}
          {state.typing && <TypingDots />}
        </div>

        {/* Quick answers */}
        <div className="min-h-[92px] shrink-0 border-t border-mock-text/10 px-4 py-3">
          {askIndex !== null && (
            <div className="flex flex-wrap gap-1.5">
              {[...questions[askIndex].options, SKIP].map((option, n) => (
                <span
                  key={option}
                  data-cursor={target(askIndex, option)}
                  className={[
                    'pop-in rounded-btn px-3 py-1.5 text-[12px] font-medium ring-1 transition-colors duration-150',
                    state.chosen === option
                      ? 'bg-brand text-brand-foreground ring-brand'
                      : option === SKIP
                        ? 'text-mock-muted ring-transparent'
                        : 'bg-mock-text/[0.06] text-mock-text ring-mock-text/15',
                  ].join(' ')}
                  style={{ animationDelay: `${n * 50}ms` }}
                >
                  {option}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </DemoScene>
  )
}
