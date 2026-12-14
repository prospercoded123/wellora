import type { ReactNode } from 'react'

/*
 * Chat bubbles on ink, shared by the hero phone and the How it works demo.
 * Bubbles pop in from their tail corner (named effect: Chat replay, `.chat-bubble-in` in index.css).
 */

export type ChatSide = 'them' | 'me'

const sides: Record<ChatSide, string> = {
  me: 'origin-bottom-right self-end rounded-[18px] rounded-br-[6px] bg-brand text-brand-foreground',
  them: 'origin-bottom-left self-start rounded-[18px] rounded-bl-[6px] bg-mock-text/[0.09] text-mock-text',
}

export function ChatBubble({ from, children, className = '' }: { from: ChatSide; children: ReactNode; className?: string }) {
  return (
    <div className={`chat-bubble-in max-w-[80%] px-3 py-2 text-[12.5px] leading-snug ${sides[from]} ${className}`}>
      {children}
    </div>
  )
}

export function TypingDots() {
  return (
    <div className="chat-bubble-in flex items-center gap-1 self-start rounded-[18px] rounded-bl-[6px] bg-mock-text/[0.09] px-3.5 py-3">
      {[0, 1, 2].map(i => (
        <span
          key={i}
          className="typing-dot size-1.5 rounded-full bg-mock-muted"
          style={{ animationDelay: `${i * 160}ms` }}
        />
      ))}
    </div>
  )
}
