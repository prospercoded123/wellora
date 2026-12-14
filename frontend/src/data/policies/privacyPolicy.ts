import type { Policy } from './types'

/*
 * Privacy policy. Copy: docs/design/copy/legal/03-privacy-policy.md (draft, needs legal review, PRD GW-1).
 * Facts from the PRD: FR-1, FR-6, FR-51, FR-52, NFR-10.
 */
export const privacyPolicy: Policy = {
  title: 'Privacy policy',
  updated: '14 December 2026',
  draft: true,
  summary:
    "We collect what we need to book your sessions, take payment and keep you safe: your account details, your preferences, your bookings, and the messages and test answers you create. Only you and the practitioner you booked can see your chat, apart from our admin team, who may open it to resolve a report, a refund or a safety concern. We log each time they do. Only you and your psychologist can see your test answers. We don't record sessions. We use a few services to run Wellora, such as payments and video. You can withdraw consents or delete your account in Settings.",
  sections: [
    {
      id: 'who',
      title: 'Who we are',
      blocks: [
        'Wellora is run by the Slum and Rural Health Initiative (SRHIN). We decide how your personal information is used on Wellora. This policy covers clients, practitioners and visitors to this website.',
      ],
    },
    {
      id: 'collect',
      title: 'What we collect',
      blocks: [
        {
          list: [
            'Account details: your name, email address, password, preferred language and your confirmation that you are 18 or older.',
            'Preferences: what you would like help with and what you want in a practitioner.',
            'Bookings and payments: sessions, amounts, references and refunds. Our payment provider handles your card details.',
            'Messages: the text and voice notes in your private chat.',
            'Tests: your answers and the results your psychologist gives you.',
            'Practitioners only: licence documents, verification records and bank details.',
            'Technical records: information about your device and how the service is used, to keep it secure and fix faults.',
          ],
        },
      ],
    },
    {
      id: 'why',
      title: 'Why we use it',
      blocks: [
        {
          list: [
            'To create your account and book, hold and pay for sessions.',
            'To run video sessions, private chat and tests.',
            'To check that practitioners are licensed.',
            'To handle refunds, reports and safety concerns.',
            'To send you notices about your bookings, payments and account.',
            'To meet our legal and financial duties.',
          ],
        },
        'Information about your health is sensitive. We ask for your consent before collecting it, and you can withdraw that consent.',
      ],
    },
    {
      id: 'sees',
      title: 'Who can see it',
      blocks: [
        {
          terms: [
            ['Your practitioner', 'Your first name, the service you booked, the session time and your chat with them. Not your email address or phone number.'],
            ['Your psychologist', 'Your answers to tests they interpret.'],
            ['Our admin team', 'Your account details and chat, only to resolve a report, a refund or a safety concern. We log each time.'],
            ['Service providers', 'Only what they need to do their job: payments, video, email, text messages and hosting.'],
            ['Authorities', 'What the law requires us to share.'],
          ],
        },
        "We don't sell your information. We don't record video sessions. Our emails and alerts never include health details or what you wrote in chat.",
      ],
    },
    {
      id: 'abroad',
      title: 'Where it is kept',
      blocks: [
        'Some of the services that run Wellora store information outside Nigeria. Where they do, we rely on the safeguards that Nigerian data protection law requires.',
      ],
    },
    {
      id: 'keeping',
      title: 'How long we keep it',
      blocks: [
        {
          list: [
            'Chat messages, voice notes and test data are deleted within 7 days of you deleting your account.',
            'Financial records are kept for 6 years with your identity removed.',
            'Records of who opened or changed sensitive information are kept for 2 years.',
          ],
        },
      ],
    },
    {
      id: 'rights',
      title: 'Your choices and rights',
      blocks: [
        'Under the Nigeria Data Protection Act 2023 you can ask to see your information, correct it, delete it, object to how we use it or withdraw a consent. You can change most of this in Settings.',
        'If you are unhappy with our answer, you can complain to the Nigeria Data Protection Commission.',
      ],
    },
    {
      id: 'changes',
      title: 'Changes to this policy',
      blocks: ['We may update this policy. If a change affects how we use your information, we will email you before it takes effect.'],
    },
  ],
  contact: { title: 'Questions about your information?', body: 'Our team can help with a request about your data.', action: 'Go to Help' },
}
