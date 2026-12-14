import { REPLY_WORKING_DAYS } from './refundPolicy'
import type { Policy } from './types'

/*
 * Terms of service. Copy: docs/design/copy/legal/04-terms-of-service.md (draft, needs legal review, PRD GW-9).
 * Facts from the PRD: FR-1, FR-12, FR-14, FR-16, FR-45, FR-49.
 */
export const terms: Policy = {
  title: 'Terms of service',
  updated: '14 December 2026',
  draft: true,
  summary:
    "Wellora connects adults with verified practitioners. Practitioners are independent, and the care you get is between you and them. Wellora isn't an emergency service. You must be 18 or older. You pay before a session is confirmed. Refunds follow our refund policy.",
  sections: [
    {
      id: 'about',
      title: 'About these terms',
      blocks: [
        'These terms are an agreement between you and the Slum and Rural Health Initiative (SRHIN), which runs Wellora. By creating an account you accept them, our Privacy policy and our Refund policy.',
      ],
    },
    {
      id: 'service',
      title: 'What Wellora is',
      blocks: [
        'Wellora lets you find a verified psychologist or occupational therapist, book and pay for sessions, meet on video, chat privately and take approved tests.',
        'Practitioners are independent. They are responsible for the care they give. Wellora does not diagnose.',
        "Wellora isn't an emergency service. If you or someone near you is in danger, call your local emergency number or go to the nearest hospital.",
      ],
    },
    {
      id: 'account',
      title: 'Your account',
      blocks: [
        {
          list: [
            'You must be 18 or older.',
            'Give us correct details and keep your password to yourself.',
            'Verify your email address before you book.',
            'Practitioner accounts are by invite only.',
          ],
        },
      ],
    },
    {
      id: 'booking',
      title: 'Booking and payment',
      blocks: [
        'Each practitioner sets their own prices. You see the total before you pay. We hold the time for 10 minutes while you pay, and the booking is confirmed once payment goes through our payment provider.',
        `Cancellations and refunds follow our Refund policy. We reply to refund requests within ${REPLY_WORKING_DAYS} working days.`,
      ],
    },
    {
      id: 'conduct',
      title: 'How to behave',
      blocks: [
        {
          list: [
            'Treat your practitioner or client with respect.',
            "Don't record a session, or share what was said or sent, without permission.",
            "Don't use chat or reviews to abuse, threaten or advertise.",
            "Don't arrange payment outside Wellora for sessions booked here.",
          ],
        },
      ],
    },
    {
      id: 'ending',
      title: 'Suspension and closing your account',
      blocks: [
        'You can delete your account in Settings. Cancel upcoming bookings first.',
        'We may suspend an account that breaks these terms or puts someone at risk. If we suspend a practitioner, we cancel their upcoming sessions and refund them in full.',
      ],
    },
    {
      id: 'law',
      title: 'Law and changes',
      blocks: [
        'The laws of the Federal Republic of Nigeria apply to these terms.',
        'We may update these terms. If we do, we will email you before the change takes effect.',
      ],
    },
  ],
  contact: { title: 'Questions about these terms?', body: 'Our team can help you understand them.', action: 'Go to Help' },
}
