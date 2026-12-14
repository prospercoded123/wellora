import { DELIVERY, SENDER, type Conversation, type Delivery, type Message, type MessageContent } from './chat'
import { createStore } from './createStore'
import { sampleChats } from '@/data/sampleChats'

/*
 * The one place chats are read and changed, shared by the dashboard and the Messages page.
 * Replace with the chat API and socket when they exist.
 */

const store = createStore<Conversation[]>('wellora-chats', () => sampleChats)

const update = (chatId: string, edit: (chat: Conversation) => Conversation) => store.set(store.get().map(c => (c.id === chatId ? edit(c) : c)))

const setDelivery = (chatId: string, messageId: string, delivery: Delivery) =>
  update(chatId, c => ({ ...c, messages: c.messages.map(m => (m.id === messageId ? { ...m, delivery } : m)) }))

/** Stands in for the socket's send and acknowledgement. */
const deliver = () => new Promise<void>(done => setTimeout(done, 500))

async function transmit(chatId: string, messageId: string) {
  // Offline: it stays "sending" and goes when the connection is back.
  if (!navigator.onLine) return
  try {
    await deliver()
    setDelivery(chatId, messageId, DELIVERY.sent)
  } catch {
    setDelivery(chatId, messageId, DELIVERY.failed)
  }
}

export function sendMessage(chatId: string, content: MessageContent) {
  const message: Message = { ...content, id: crypto.randomUUID(), from: SENDER.me, sentAt: new Date().toISOString(), delivery: DELIVERY.sending }
  update(chatId, c => (c.closed ? c : { ...c, messages: [...c.messages, message] }))
  void transmit(chatId, message.id)
}

export function retryMessage(chatId: string, messageId: string) {
  setDelivery(chatId, messageId, DELIVERY.sending)
  void transmit(chatId, messageId)
}

/** Chat opens once a booking is paid (FR-29). */
export function startChat(person: Pick<Conversation, 'id' | 'name' | 'profession' | 'photo'>) {
  if (!store.get().some(c => c.id === person.id)) store.set([...store.get(), { ...person, closed: false, unread: 0, messages: [] }])
}

export function markRead(chatId: string) {
  if (store.get().some(c => c.id === chatId && c.unread > 0)) update(chatId, c => ({ ...c, unread: 0 }))
}

window.addEventListener('online', () => {
  for (const c of store.get()) for (const m of c.messages) if (m.delivery === DELIVERY.sending) void transmit(c.id, m.id)
})

const lastSent = (c: Conversation) => c.messages.at(-1)?.sentAt ?? ''

/** Conversations, newest first. */
export function useChats() {
  const all = store.use()
  return [...all].sort((a, b) => lastSent(b).localeCompare(lastSent(a)))
}
