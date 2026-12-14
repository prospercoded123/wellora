import { useSyncExternalStore } from 'react'
import { DELIVERY, SENDER, type Conversation, type Delivery, type Message, type MessageContent } from './chat'
import { sampleChats } from '@/data/sampleChats'

/*
 * The one place chats are read and changed, shared by the dashboard and the Messages page.
 * It keeps them for the browser tab (sessionStorage), so moving between pages loses nothing.
 * Replace with the chat API and socket when they exist.
 */

const STORAGE_KEY = 'wellora-chats'
const listeners = new Set<() => void>()

function load(): Conversation[] {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY)
    if (saved) return JSON.parse(saved) as Conversation[]
  } catch {
    // Blocked or unreadable storage: start from the beginning.
  }
  return sampleChats
}

let chats = load()

function change(next: Conversation[]) {
  chats = next
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Full or blocked storage: the chat lasts until the page changes.
  }
  listeners.forEach(notify => notify())
}

const update = (chatId: string, edit: (chat: Conversation) => Conversation) => change(chats.map(c => (c.id === chatId ? edit(c) : c)))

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

export function markRead(chatId: string) {
  if (chats.some(c => c.id === chatId && c.unread > 0)) update(chatId, c => ({ ...c, unread: 0 }))
}

window.addEventListener('online', () => {
  for (const c of chats) for (const m of c.messages) if (m.delivery === DELIVERY.sending) void transmit(c.id, m.id)
})

const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}

const lastSent = (c: Conversation) => c.messages.at(-1)?.sentAt ?? ''

/** Conversations, newest first. */
export function useChats() {
  const all = useSyncExternalStore(subscribe, () => chats)
  return [...all].sort((a, b) => lastSent(b).localeCompare(lastSent(a)))
}
