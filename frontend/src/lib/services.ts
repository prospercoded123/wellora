import type { SupportType } from '@/data/preferences'

/** What a service is called on a booking, a session and a receipt. */
export const SERVICE_NAMES: Record<SupportType, string> = {
  psychology: 'Talk therapy',
  occupational_therapy: 'Occupational therapy',
  online_test: 'Online test',
}

export const ONLINE_TEST: SupportType = 'online_test'
