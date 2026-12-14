import { useCallback, useEffect, useState } from 'react'
import AppShell from '@/components/app/AppShell'
import ChatList from '@/components/app/chat/ChatList'
import ChatThread from '@/components/app/chat/ChatThread'
import ProfilePanel from '@/components/app/chat/ProfilePanel'
import { CHAT_PARAM, chatHref } from '@/lib/chat'
import { markRead, useChats } from '@/lib/chatStore'
import { ROUTES } from '@/lib/routes'
import { LARGE_SCREEN, useMediaQuery } from '@/lib/useMediaQuery'

// Copy: docs/design/copy/client/06-chat.md

const openFromUrl = () => new URLSearchParams(window.location.search).get(CHAT_PARAM)

/**
 * Two panes on desktop: conversations and the open one, plus the practitioner's profile on request. Phones show the list, then the chat full
 * screen. The open chat lives in the address (?with=), so links and the back button work.
 */
export default function MessagesPage() {
  const chats = useChats()
  const desktop = useMediaQuery(LARGE_SCREEN)
  const [picked, setPicked] = useState(openFromUrl)
  const [profileOpen, setProfileOpen] = useState(false)
  const closeProfile = useCallback(() => setProfileOpen(false), [])
  // Desktop always has a chat open; phones only the one that was asked for.
  const chat = chats.find(c => c.id === picked) ?? (desktop ? chats[0] : undefined)

  useEffect(() => {
    const onBack = () => setPicked(openFromUrl())
    window.addEventListener('popstate', onBack)
    return () => window.removeEventListener('popstate', onBack)
  }, [])

  useEffect(() => {
    if (chat) markRead(chat.id)
  }, [chat?.id])

  const open = useCallback((id: string | null) => {
    window.history.pushState(null, '', id ? chatHref(id) : ROUTES.messages)
    setProfileOpen(false)
    setPicked(id)
  }, [])

  const inChat = !desktop && Boolean(chat)

  return (
    <AppShell immersive={inChat} fill>
      <div
        className={`relative overflow-hidden bg-card lg:grid lg:h-full lg:grid-cols-[280px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] ${profileOpen ? 'xl:grid-cols-[280px_minmax(0,1fr)_260px]' : ''} lg:rounded-card lg:ring-1 lg:ring-foreground/10 ${
          inChat ? 'grid h-dvh' : 'rounded-card ring-1 ring-foreground/10'
        }`}
      >
        <ChatList chats={chats} activeId={chat?.id} onOpen={open} className={`lg:flex lg:border-r lg:border-border ${inChat ? 'hidden' : 'flex'}`} />
        {chat && <ChatThread key={chat.id} chat={chat} onBack={() => open(null)} onProfile={() => setProfileOpen(true)} />}
        {chat && profileOpen && <ProfilePanel chat={chat} onClose={closeProfile} />}
      </div>
    </AppShell>
  )
}
