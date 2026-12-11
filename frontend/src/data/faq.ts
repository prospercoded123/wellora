import { ROUTES } from '@/lib/routes'

/*
 * FAQ, grouped by who is asking. Copy: docs/design/copy/public/09-faq.md.
 * Practitioner answers use PRD rules; the refund window and minimum payout are the proposed defaults (FR-80).
 */

export const FAQ_AUDIENCE = {
  clients: 'clients',
  practitioners: 'practitioners',
} as const

export type FaqAudience = (typeof FAQ_AUDIENCE)[keyof typeof FAQ_AUDIENCE]

export type Faq = { question: string; answer: string; link?: { label: string; href: string } }

export type FaqGroup = {
  id: FaqAudience
  tab: string
  items: Faq[]
  help: { title: string; body: string; action: string; href: string }
}

/** One group per audience; tabs show them in this order. */
export const faqGroups: Record<FaqAudience, FaqGroup> = {
  [FAQ_AUDIENCE.clients]: {
    id: FAQ_AUDIENCE.clients,
    tab: 'For clients',
    items: [
      {
        question: 'Do I have to be in crisis to use Wellora?',
        answer: 'No. Many people come because of stress or a hard season.',
      },
      {
        question: 'Is Wellora for emergencies?',
        answer: "No. If you're in danger, use the crisis page.",
        link: { label: 'Get help now', href: '#crisis' },
      },
      {
        question: "What's the difference between a psychologist and an occupational therapist?",
        answer:
          'A psychologist helps you work through thoughts, feelings and behaviour. An occupational therapist helps you build the daily routines and skills that support your wellbeing.',
      },
      {
        question: 'Can I choose my practitioner?',
        answer: 'Yes. You can browse and pick.',
      },
      {
        question: 'What do I need for a video session?',
        answer:
          'A phone or laptop with a camera, a microphone and a steady connection. If your connection drops, you can rejoin from the session page.',
      },
      {
        question: "Can I use Wellora if I'm under 18?",
        answer: 'Not yet. Wellora is for adults.',
      },
      {
        question: 'How do I get a refund?',
        answer:
          "Cancel 24 hours or more before and you're refunded in full. For anything else, send us a request from your booking and we'll review it.",
        link: { label: 'Read the refund policy', href: ROUTES.refunds },
      },
    ],
    help: {
      title: 'Still have questions?',
      body: "Can't find your answer? Send us a message and a person on our team will get back to you.",
      action: 'Contact support',
      href: '#help',
    },
  },
  [FAQ_AUDIENCE.practitioners]: {
    id: FAQ_AUDIENCE.practitioners,
    tab: 'For practitioners',
    items: [
      {
        question: 'How do I join Wellora?',
        answer:
          "We're invite-only for now. Get in touch and we'll tell you what we need. Your profile goes live once we've checked your licence.",
      },
      {
        question: 'How do you check my licence?',
        answer: 'We check it on NAMMS before your profile goes live, and again every year.',
      },
      {
        question: 'Do I set my own fees and hours?',
        answer: "Yes. You set your services, your fee for each and your weekly hours. You can block off any time you're away.",
      },
      {
        question: 'How much does Wellora keep?',
        answer: "We keep a commission on each session. You'll see the rate in your practitioner agreement before you sign.",
      },
      {
        question: 'When do I get paid?',
        answer:
          'Each session has a 3-day refund window after it ends. Then your share is yours to withdraw to your bank account once you have ₦5,000 or more. You can also turn on weekly payouts.',
      },
      {
        question: "What if a client doesn't turn up?",
        answer: "If you joined and your client didn't, you keep your share. The client doesn't get a refund.",
      },
      {
        question: 'What do I see about my clients?',
        answer: 'Their first name, the service they booked and the session time. Never their email or phone number. You talk through private chat on Wellora.',
      },
    ],
    help: {
      title: 'Thinking of joining?',
      body: "Tell us a little about your practice and we'll get back to you about an invite.",
      action: 'Get in touch',
      href: '#for-practitioners',
    },
  },
}
