import { ChatCircleIcon, CalendarDotsIcon, GearSixIcon, HouseIcon, MagnifyingGlassIcon, QuestionIcon, type Icon } from '@phosphor-icons/react'
import { ROUTES } from '@/lib/routes'

export type AppLink = { label: string; href: string; icon: Icon }

/** The four sections: sidebar on desktop, bottom tabs on phones. */
export const SECTIONS_NAV: AppLink[] = [
  { label: 'Home', href: ROUTES.app, icon: HouseIcon },
  { label: 'Find', href: ROUTES.find, icon: MagnifyingGlassIcon },
  { label: 'Sessions', href: ROUTES.sessions, icon: CalendarDotsIcon },
  { label: 'Messages', href: ROUTES.messages, icon: ChatCircleIcon },
]

export const TOOLS_NAV: AppLink[] = [
  { label: 'Settings', href: ROUTES.settings, icon: GearSixIcon },
  { label: 'Help', href: ROUTES.help, icon: QuestionIcon },
]

/** The assistant's name. It helps find a practitioner; it never diagnoses (PRD FR-63 to FR-69). */
export const ASSISTANT = 'Ora'
