import { ASSISTANT } from './appNav'
import { ROUTES, SESSION_TABS, sessionsTabHref } from '@/lib/routes'

/*
 * Everything search can jump to, nested options included. `path` is the trail shown under the label;
 * `words` are other things people might type. Add a row here when a screen gains an option.
 */
export type SearchItem = { label: string; path: string[]; href: string; words?: string }

const settings = (section: string, hash: string, items: [label: string, words?: string][]): SearchItem[] =>
  items.map(([label, words]) => ({ label, words, path: ['Settings', section], href: `${ROUTES.settings}#${hash}` }))

export const SEARCH_ITEMS: SearchItem[] = [
  { label: 'Home', path: [], href: ROUTES.app, words: 'overview dashboard calendar' },
  { label: 'Find a practitioner', path: [], href: ROUTES.find, words: 'psychologist therapist directory book' },
  { label: 'Sessions', path: [], href: ROUTES.sessions, words: 'appointments bookings' },
  { label: 'Messages', path: [], href: ROUTES.messages, words: 'chat inbox' },
  { label: 'Cancel a session', path: ['Sessions'], href: ROUTES.sessions, words: 'refund' },
  { label: 'Reschedule a session', path: ['Sessions'], href: ROUTES.sessions, words: 'move change time' },
  { label: 'Ask for a refund', path: ['Sessions'], href: sessionsTabHref(SESSION_TABS.past), words: 'money back' },
  { label: 'Regular sessions', path: ['Sessions'], href: sessionsTabHref(SESSION_TABS.regular), words: 'weekly monthly recurring subscription' },
  { label: 'Online tests', path: ['Sessions'], href: sessionsTabHref(SESSION_TABS.tests), words: 'assessment certificate' },
  { label: 'Settings', path: [], href: ROUTES.settings },
  ...settings('Your details', 'details', [['Name'], ['Email'], ['Phone number', 'mobile']]),
  ...settings('Language', 'language', [['Preferred session language', 'english pidgin yoruba igbo hausa']]),
  ...settings('Notifications', 'notifications', [
    ['Reminders before sessions', 'alerts email'],
    ['New message alerts', 'email'],
    ['Receipts and refunds', 'email'],
    ['Tips and news from Wellora', 'marketing unsubscribe'],
  ]),
  ...settings('Saved card', 'card', [['Saved card', 'payment bank']]),
  ...settings('Privacy and consents', 'privacy', [['What you have agreed to', 'data'], ['Withdraw a consent']]),
  ...settings('Delete account', 'delete', [['Delete your account', 'close remove data']]),
  { label: 'What you want to talk about', path: ['Preferences'], href: ROUTES.start, words: 'topics stress mood anxiety' },
  { label: 'Kind of support', path: ['Preferences'], href: ROUTES.start, words: 'psychologist occupational test' },
  { label: 'Languages you speak', path: ['Preferences'], href: ROUTES.start },
  { label: 'Times that suit you', path: ['Preferences'], href: ROUTES.start, words: 'mornings evenings weekends' },
  { label: 'Budget per session', path: ['Preferences'], href: ROUTES.start, words: 'price naira' },
  { label: `Ask ${ASSISTANT}`, path: ['Tools'], href: ROUTES.find, words: 'ai assistant suggest' },
  { label: 'Help and support', path: ['Help'], href: ROUTES.help, words: 'contact questions' },
  { label: 'Crisis help', path: ['Help'], href: ROUTES.crisis, words: 'emergency danger' },
  { label: 'How we verify', path: ['Help'], href: ROUTES.howWeVerify, words: 'licence namms' },
  { label: 'How we rank', path: ['Help'], href: ROUTES.howWeRank, words: 'order matching' },
  { label: 'Refund policy', path: ['Policies'], href: ROUTES.refunds },
  { label: 'Privacy policy', path: ['Policies'], href: ROUTES.privacy, words: 'data' },
  { label: 'Terms of service', path: ['Policies'], href: ROUTES.terms },
]
