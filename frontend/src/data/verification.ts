import { CalendarCheckIcon, CertificateIcon, IdentificationBadgeIcon } from '@phosphor-icons/react'
import type { IconItem } from '@/components/page/IconList'

/** What every profile shows. Copy: docs/design/copy/public/04-verification.md. */
export const profileChecks: IconItem[] = [
  { icon: IdentificationBadgeIcon, title: 'Their profession', detail: 'Psychologist or occupational therapist' },
  { icon: CertificateIcon, title: 'The licence we checked on NAMMS' },
  { icon: CalendarCheckIcon, title: 'When we last checked' },
]
