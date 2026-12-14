import type { Policy } from './types'

/*
 * Refund policy. Copy: docs/design/copy/legal/02-refund-policy.md (draft, needs legal review).
 * Rules from the PRD: FR-16, FR-17, FR-22, FR-27, FR-49, FR-80, FR-84 and the session outcome table.
 */

export const REFUND_WINDOW_DAYS = 3 // FR-80 proposed default; admins can set 1 to 7
export const REPLY_WORKING_DAYS = 5 // PRD guardrail

export const refundPolicy: Policy = {
  title: 'Refund policy',
  updated: '11 December 2026',
  draft: true,
  summary: `Cancel 24 hours or more before your session and you're refunded in full. Cancel less than 24 hours before and there's no refund. If your practitioner doesn't show, or a technical fault ends your session, you get a full refund or a free rebooking. Refunds go back to the card you paid with. Ask for a refund from your booking and we'll reply within ${REPLY_WORKING_DAYS} working days.`,
  glance: {
    title: 'At a glance',
    rows: [
      { when: 'You cancel 24 hours or more before', outcome: 'Full refund', refund: true },
      { when: 'You cancel less than 24 hours before', outcome: 'No refund', refund: false },
      { when: 'You reschedule 24 hours or more before', outcome: 'Free', refund: true },
      { when: 'You reschedule less than 24 hours before', outcome: 'Counts as a cancellation', refund: false },
      { when: "You don't join your session", outcome: 'No refund', refund: false },
      { when: "Your practitioner doesn't join", outcome: 'Full refund or free rebooking', refund: true },
      { when: 'A technical fault cuts your session short', outcome: 'Full refund or free rebooking', refund: true },
      { when: 'Your practitioner cancels or leaves Wellora', outcome: 'Full refund', refund: true },
    ],
  },
  sections: [
    {
      id: 'scope',
      title: 'Who this policy covers',
      blocks: [
        'This policy applies to payments you make on Wellora for video sessions, including sessions paid for through a monthly plan. It forms part of our Terms of service. Where the two differ on refunds, this policy applies.',
      ],
    },
    {
      id: 'words',
      title: 'Words we use',
      blocks: [
        {
          terms: [
            ['Session', 'A video session you have booked and paid for with a practitioner on Wellora.'],
            ['Start time', 'The time shown on your booking, in your timezone.'],
            ['Total', 'Everything you paid for the session, including the service fee.'],
            ['Refund window', `The ${REFUND_WINDOW_DAYS} days after a session ends. Requests about a session that has already happened must reach us within this window.`],
            ['Card you paid with', 'The card used for the payment. We refund to this card only.'],
          ],
        },
      ],
    },
    {
      id: 'cancelling',
      title: 'Cancelling a session',
      blocks: [
        'You can cancel any upcoming session from Your sessions. Before you confirm, we show you whether you will get a refund and how much.',
        {
          list: [
            'Cancel 24 hours or more before the start time and we refund the total in full.',
            'Cancel less than 24 hours before and there is no refund. Your practitioner has kept that time for you.',
          ],
        },
        'We count the 24 hours back from the start time. A session at 4:00 pm on Thursday can be cancelled with a full refund until 4:00 pm on Wednesday.',
      ],
    },
    {
      id: 'rescheduling',
      title: 'Rescheduling',
      blocks: [
        'You can move a session to another free time with the same practitioner. Rescheduling 24 hours or more before the start time is free. Less than 24 hours before, it counts as a cancellation and there is no refund.',
      ],
    },
    {
      id: 'problems',
      title: 'When something goes wrong',
      blocks: [
        "You don't have to ask in these cases. We check every session after it ends and contact you with your options.",
        {
          list: [
            "Your practitioner doesn't join: if only you joined, you can choose a full refund or a free rebooking.",
            'A technical fault: if you and your practitioner were together for less than 10 minutes because the connection failed, you can choose a full refund or a free rebooking.',
          ],
        },
        `For anything else that went wrong in a session, ask for a refund within the refund window. A person on our team will look at it.`,
      ],
    },
    {
      id: 'missed',
      title: 'If you miss your session',
      blocks: [
        "If your practitioner joined and you didn't, there is no refund. If something outside your control stopped you, ask for a refund within the refund window and tell us what happened. We'll consider it.",
      ],
    },
    {
      id: 'monthly',
      title: 'Monthly plans',
      blocks: [
        'With a monthly plan, we charge your card once a month, 3 days before the first session of that month.',
        {
          list: [
            'Cancelling the plan stops future charges straight away.',
            'Sessions you have already paid for stay booked. To get money back for one of them, cancel it 24 hours or more before its start time.',
            'While a plan is paused, we charge nothing.',
          ],
        },
      ],
    },
    {
      id: 'practitioner-cancels',
      title: 'If your practitioner cancels or leaves Wellora',
      blocks: [
        'If your practitioner cancels a session, or stops practising on Wellora, we refund every affected session in full. You don\'t need to ask. We\'ll also help you find someone else if you want to.',
      ],
    },
    {
      id: 'asking',
      title: 'How to ask for a refund',
      blocks: [
        {
          steps: [
            'Open the session in Your sessions and choose Ask for a refund.',
            "Tell us what happened. Please don't include health details or what was said in your session.",
            `A person on our team reads every request. We reply within ${REPLY_WORKING_DAYS} working days with our decision and the reason for it.`,
          ],
        },
        'You can follow your request in Your sessions. It shows as Under review, Approved or Declined.',
      ],
    },
    {
      id: 'paying-back',
      title: 'How you get your money back',
      blocks: [
        'Approved refunds go back to the card you paid with, through our payment provider. We start the refund on the day we approve it. Most banks show it within 5 to 10 working days.',
        "We email you a receipt with the amount, date and reference. We can't refund to a different card, a bank account or in cash.",
      ],
    },
    {
      id: 'changes',
      title: 'Changes to this policy',
      blocks: [
        'We may update this policy. If we do, we will email you before the change takes effect. A session follows the policy in place when you paid for it.',
      ],
    },
  ],
  contact: {
    title: 'Questions about a refund?',
    body: 'Our team can help with a booking, a payment or a request you have already sent.',
    action: 'Go to Help',
  },
}
