---
name: wellora-language
description: Wellora's voice and vocabulary. Use when writing or changing user-facing copy: frontend labels, buttons, errors, empty states, consent text, onboarding, notifications, marketing pages, legal and policy pages, and emails. Do not use for backend issues, application logic, debugging or frontend code changes that leave the words alone. Use it whenever a task changes copy, even if it also changes functionality.
---

# Wellora language

Status: direction chosen by the owner on 2026-12-09 (mix of Steady Guide and Everyday Naija). Pidgin lines are provisional until a Pidgin speaker reviews them. Research: [references/audience-research.md](references/audience-research.md).

## Product and audience

Wellora connects adults in Nigeria with verified psychologists and occupational therapists. Clients book and pay per session (or monthly for recurring care), meet on video inside Wellora, chat privately, and can take approved online tests that a psychologist scores. Practitioners and admins also use it.

Primary reader: an urban adult, often a first-time client, nervous about stigma and privacy, careful with money. Secondary: practitioners (professional, busy), admins (functional).

Wellora is not an emergency service and does not diagnose. AI, if shipped, only suggests practitioners.

## Voice

Wellora speaks like a calm, well-informed friend who is good at explaining things. Not a clinician, not a hype brand.

- Second person ("you"), first person plural for the company ("we"). Contractions always.
- Short sentences. One idea each. Vary length so it does not drum.
- Everyday words first: stress, tired, a lot on your mind, overthinking. Name a clinical term once, in plain words, only when needed.
- Never frame the reader as broken, sick or weak. Talking to someone is ordinary.
- Facts first, warmth second. No pity, no urgency, no guilt.
- Nigerian English spelling (British: organisation, programme, colour). Currency ₦8,000. Times 4:00 pm WAT, dates 12 December 2026.

### Register by surface

| Surface | Mix | Notes |
|---|---|---|
| Home, landing, marketing headings | Steady Guide with a light touch of Everyday Naija | One Pidgin or street-warm line per page at most, in a heading, hero or sign-off. Never in the body of a section that explains money, data or safety. |
| Labels, buttons, product UI, emails | Steady Guide | Plain, stable, no Pidgin, no jokes. |
| Consent, payments, refunds, safety, crisis | Steady Guide at its calmest | Short, exact, no personality flourishes. |
| Privacy, terms, data policy, practitioner agreement | Formal and precise | Defined terms, full sentences, still no jargon where a plain word works. Add a plain-language summary at the top. |

## Vocabulary

| Use | Avoid | Why |
|---|---|---|
| practitioner (psychologist, occupational therapist when specific) | provider, clinician, professional | Matches the product and PRD. |
| session | appointment, consultation | One word for the booked call. |
| verified | certified, approved, accredited | Verified means we checked the licence with the regulator. Say that. |
| you, your | the user, the patient | Clients are people, not patients. |
| test | assessment, screening (unless a psychologist uses it) | Matches "online testing". Say what it is for. |
| private chat | secure messaging | Plain. |
| talk to someone | seek help, get treatment | Lowers stigma. |
| not an emergency service | (never soften) | Required notice. |
| refund window | cooling-off period | Plain. |

Pidgin and Nigerian expressions: use only well-known ones (no wahala, well done, how far). Do not invent slang or spell Pidgin phonetically for effect. Check every Pidgin line with a speaker.

## Consent and trust rules

1. Say what we collect, who can see it and why, in one or two sentences. The full policy sits behind a link.
2. Each consent is its own choice: health details, video, chat, payment, test, AI recommendations. Never bundle them.
3. No pre-ticked boxes. The decline option is as visible as accept. No guilt, no urgency.
4. Say how to withdraw, where, and what changes when you do.
5. Name the people: "you, your practitioner and our admin team (who open it only to resolve a report, refund or safety concern, and we log it)", not "authorised parties". Never say a chat is visible only to you and your practitioner: admins can access it.
6. Before any payment: time in the reader's timezone, total price, refund policy, consent. Show the price in ₦.
7. Say plainly what Wellora does not do: no recordings, no diagnosis, no emergency response.
8. Crisis information and "not an emergency service" stay one tap away on every page and in chat.
9. Claims about verification must be true: "We check every licence with the regulator" only where the process exists (PRD GW-3). No invented numbers, ratings, testimonials or outcomes.
10. This guide is not legal approval. Consent wording needs legal review (PRD GW-1).

## Tone by situation

- Exploring (home, directory): warmest, a little personality.
- Booking and onboarding: calm, clear steps, one question at a time.
- Payment and refunds: exact, no jokes. State what happened, whether money moved, what to do.
- Errors: say what happened and how to recover. Never blame. No humour.
- Safety and crisis: shortest sentences, plain, no marketing.
- Emails: lead with the event and the next step. Transactional emails carry no promotion.

## Examples (approved direction, copy to be confirmed in docs/design/copy/ files)

Hero (home): **Talk to someone qualified. Privately.**
Support: Every Wellora practitioner is verified. Book, pay and meet on video, all in one place.

Hero alternative with a light Naija touch (provisional): **No need to carry it alone.**

CTA: **Find a practitioner**. Not "Get started".

Consent, video: "We'll use your camera and microphone only during your session. Wellora doesn't record sessions. You can turn either off at any time." [ ] I agree to video sessions on Wellora.

Empty state (no bookings): "No sessions yet. When you book one, it'll show up here."

Payment error: "That payment didn't go through. You haven't been charged. Try again, or use a different card."

Booking email subject: *Your session is booked for Tuesday, 4:00 pm*
Opening: "Hi Ada, you're all set. Your session with Dr Bello is on Tuesday, 15 December at 4:00 pm WAT. Here's how to join."

Chat notice: "This chat isn't for emergencies. If you're in danger, call [verified crisis contact]."

What the examples teach: plain verbs, contractions, the reader named, money and data stated first, no exclamation marks in anything about money or data.

## Writing workflow

1. Read the PRD requirement and any existing copy in `docs/design/copy/`. Keep good lines.
2. Identify the reader's task and the one action.
3. Draft in the register for the surface above. Check facts against the PRD; use stable terms from the vocabulary table.
4. Run the humanizer skill, keeping this voice.
5. Primary headings, section headings and CTA labels must fit in one or two rendered lines at the target widths. Shorten the words; do not shrink or truncate.
6. Read it aloud as a nervous first-time client. Cut anything that sounds like a brand.

## Maintenance

User corrections override these rules. Keep provisional items (Pidgin lines, verification claims, crisis contacts) separate from approved ones, and update this file when the voice changes.
