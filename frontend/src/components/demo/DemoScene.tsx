import type { ReactNode } from 'react'
import type { Demo } from './useDemo'

/*
 * A small Wellora app window for the How it works demo: a top bar with the screen name, the
 * screen itself, and the demo hand above it. Exposed to screen readers as one image.
 */

type DemoSceneProps = {
  demo: Demo
  /** Screen name in the top bar. */
  screen: string
  /** What the scene shows, for screen readers. */
  label: string
  children: ReactNode
  className?: string
}

export default function DemoScene({ demo, screen, label, children, className = '' }: DemoSceneProps) {
  const { cursor, viewRef } = demo
  return (
    <div ref={viewRef} role="img" aria-label={label} className={`relative ${className}`}>
      <div ref={cursor.stageRef} aria-hidden="true" className="relative flex h-full select-none flex-col overflow-hidden rounded-[14px] bg-mock-surface ring-1 ring-mock-text/10">
        <div className="flex h-9 shrink-0 items-center border-b border-mock-text/10 px-3.5">
          <span className="flex gap-1.5">
            {[0, 1, 2].map(i => (
              <span key={i} className="size-2 rounded-full bg-mock-frame" />
            ))}
          </span>
          <span className="flex-1 text-center text-caption font-medium text-mock-muted">{screen}</span>
          <span className="w-[34px]" />
        </div>
        <div className="relative min-h-0 flex-1">{children}</div>

        {/* Demo hand: an arrow for mouse screens, a fingertip for touch screens */}
        <div ref={cursor.pointerRef} className="demo-hand pointer-events-none absolute left-0 top-0 z-30 opacity-0">
          <span className="demo-hand-ripple absolute -left-3 -top-3 size-6 rounded-full border-2 border-mock-accent" />
          <svg width="20" height="22" viewBox="0 0 20 22" className="demo-hand-arrow pointer-coarse:hidden drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
            <path d="M2 1.5v16.2l4.3-4.1 2.9 6.6 2.8-1.2-2.9-6.5h6.1L2 1.5z" fill="#fff" stroke="var(--block-ink)" strokeWidth="1.3" strokeLinejoin="round" />
          </svg>
          <span className="demo-hand-tip absolute -left-3 -top-3 hidden size-6 rounded-full bg-mock-text/45 ring-2 ring-mock-text/70 pointer-coarse:block" />
        </div>
      </div>
    </div>
  )
}
