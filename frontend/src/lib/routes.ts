/** Page paths. No router yet: App picks the page from the path. */
export const ROUTES = {
  home: '/',
  crisis: '/crisis',
  howWeVerify: '/how-we-verify',
  howWeRank: '/how-we-rank',
  pricing: '/pricing',
  forPractitioners: '/for-practitioners',
  practitioners: '/practitioners',
  help: '/help',
  privacy: '/privacy',
  terms: '/terms',
  refunds: '/refunds',
  signUp: '/signup',
  logIn: '/login',
  start: '/start',
  resetPassword: '/reset',
  app: '/app',
  find: '/app/find',
  sessions: '/app/sessions',
  messages: '/app/messages',
  settings: '/app/settings',
} as const

export type Route = (typeof ROUTES)[keyof typeof ROUTES]

/** The tabs of the Sessions page, opened with `?tab=`. */
export const TAB_PARAM = 'tab'
export const SESSION_TABS = { upcoming: 'upcoming', past: 'past', regular: 'regular', tests: 'tests' } as const
export type SessionTab = (typeof SESSION_TABS)[keyof typeof SESSION_TABS]
export const sessionsTabHref = (tab: SessionTab) => `${ROUTES.sessions}?${TAB_PARAM}=${tab}`

/** Id of the contact block on pages that have one, for links such as `/help#contact`. */
export const CONTACT_ID = 'contact'

export const currentPath = () => window.location.pathname.replace(/\/$/, '') || ROUTES.home

/** A home page anchor (`#pricing`) stays as is on the home page and points home from anywhere else. */
export const homeHref = (href: string) =>
  href.startsWith('#') && currentPath() !== ROUTES.home ? `${ROUTES.home}${href}` : href

/** True inside the signed-in dashboard. */
export const isAppPath = (path: string) => path === ROUTES.app || path.startsWith(`${ROUTES.app}/`)

/** Whether a dashboard link is the section you're in (Home only on its own path). */
export const isCurrentSection = (href: string) => {
  const path = currentPath()
  return href === ROUTES.app ? path === href : path === href || path.startsWith(`${href}/`)
}
