import { samplePractitioners, type SamplePractitioner } from './samplePractitioners'
import { DELIVERY, MESSAGE_KIND, SENDER, slug, type Conversation, type Message, type Sender } from '@/lib/chat'

/* Made-up chats until the API exists (frontend/gaps.md). Only practitioners the client has booked (FR-29). */

const [adaeze, ibrahim, funmi] = samplePractitioners

const text = (id: string, from: Sender, hoursAgo: number, body: string): Message => ({
  id,
  from,
  kind: MESSAGE_KIND.text,
  body,
  sentAt: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(),
  ...(from === SENDER.me && { delivery: DELIVERY.read }),
})

const chat = (person: SamplePractitioner, messages: Message[], unread = 0, closed = false): Conversation => ({
  id: slug(person.name),
  name: person.name,
  profession: person.profession,
  photo: person.photo,
  closed,
  unread,
  messages,
})

export const sampleChats: Conversation[] = [
  chat(
    adaeze,
    [
      text('a1', SENDER.them, 146, 'Good to meet you today. Take the week to notice when your shoulders tense up.'),
      text('a2', SENDER.me, 145, "I will. It's mostly late at night."),
      text('a3', SENDER.them, 144, "That's useful to know. We can start there next time."),
      text('a4', SENDER.me, 4, "Looking forward to tomorrow. I've written a few things down."),
      text('a5', SENDER.them, 2, "Bring them along. There's no need to tidy them up."),
      text('a6', SENDER.them, 1, 'See you tomorrow. Find a quiet spot if you can.'),
    ],
    2,
  ),
  chat(ibrahim, [
    text('i1', SENDER.me, 52, 'Can we talk about work pressure at our next session?'),
    text('i2', SENDER.them, 50, 'Thanks for the note. We can talk it through.'),
  ]),
  chat(
    funmi,
    [
      text('f1', SENDER.them, 270, "Here's the morning routine we talked about. Start with just one step."),
      text('f2', SENDER.me, 268, 'Thank you. That feels manageable.'),
    ],
    0,
    true,
  ),
]
