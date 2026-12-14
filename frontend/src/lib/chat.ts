import { ROUTES } from './routes'

/*
 * Chat shapes and rules: PRD FR-29 to FR-33, FR-87, FR-88. Columns follow prd/04-architecture.md
 * (kind text or voice, audio seconds). No chat API exists yet; lib/chatStore.ts stands in for it.
 */

export const SENDER = { me: 'me', them: 'them' } as const
export const MESSAGE_KIND = { text: 'text', voice: 'voice' } as const
export const DELIVERY = { sending: 'sending', sent: 'sent', read: 'read', failed: 'failed' } as const

export type Sender = (typeof SENDER)[keyof typeof SENDER]
export type Delivery = (typeof DELIVERY)[keyof typeof DELIVERY]

export type MessageContent =
  | { kind: typeof MESSAGE_KIND.text; body: string }
  | { kind: typeof MESSAGE_KIND.voice; audioUrl: string; audioSeconds: number }

export type Message = MessageContent & {
  id: string
  from: Sender
  /** ISO time. */
  sentAt: string
  /** Own messages only. */
  delivery?: Delivery
}

export type Conversation = {
  /** The practitioner's slug, so a link reads as who it is with. */
  id: string
  name: string
  profession: string
  photo: string
  /** Set when the practitioner closes the chat (FR-87): history stays, nothing new can be sent. */
  closed: boolean
  unread: number
  messages: Message[]
}

/** Longest voice note (FR-88). */
export const MAX_VOICE_SECONDS = 120

/** Query key that opens one conversation: /app/messages?with=adaeze-okafor */
export const CHAT_PARAM = 'with'
export const chatHref = (id: string) => `${ROUTES.messages}?${CHAT_PARAM}=${id}`

export const slug = (name: string) => name.toLowerCase().replace(/\s+/g, '-')

/** 75 to "1:15". */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

export const preview = (message?: Message) => {
  if (!message) return ''
  const text = message.kind === MESSAGE_KIND.voice ? `Voice note, ${clock(message.audioSeconds)}` : message.body
  return message.from === SENDER.me ? `You: ${text}` : text
}
