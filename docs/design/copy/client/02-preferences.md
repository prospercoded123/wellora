# Preferences (first-time guide)

## On the page

### Intro

Heading: Let's find someone who fits

Subtitle: Answer what you like. Every question can be skipped, and you can change your answers any time.

Buttons: Start, Skip for now

### Questions

Each question has a Skip link.

1. What would you like to talk about? Options: Stress, Low mood, Worry or anxiety, Relationships, Work or study, Grief, Something else, Not sure yet
2. What kind of support? Options: Talk therapy with a psychologist, Occupational therapy, An online test, Not sure yet
3. Which languages are you comfortable in? Options: English, Nigerian Pidgin, Yoruba, Igbo, Hausa
4. When suits you? Options: Weekday mornings, Weekday evenings, Weekends
5. What's your budget per session? Field: ₦{min} to ₦{max}

Privacy line under the first question:
What you choose here is only used to sort practitioners for you. Practitioners can't see it.

Buttons: Next, Skip, Back

### Done

Heading: That's it

Body: Here are practitioners who match. You can change your answers any time in Settings.

Button: See practitioners

### As built (2026-12-14, needs approval)

Intro subtitle: Every question can be skipped. Privacy line: Practitioners can't see your answers. Question 3: Which languages suit you? With a tick box: Only show practitioners who speak my language. Budget fields: From (₦), To (₦). Budget error: The lowest amount is more than the highest. Swap or change them. Done, until matching works: Matching isn't open yet, so your answers aren't saved.

Desktop preview panel: Only you see this. Your profile. Budget per session, Support (Psychologist, Occupational, Online test), Talking about, Languages, Good times, My languages only.

## Notes (not shown)

- PRD FR-8 and FR-78 are the source for the questions. Saving waits for a later data-model decision: the current table keeps weekdays, not mornings or evenings, and has no language-only switch.

- Job: Let a nervous first-timer narrow the list without feeling profiled.
- Line budget: heading 1 line, subtitle 2, option labels 1 line
- Shows when: after first verified login, and from Settings
- Visual: one question per screen, progress dots
- Proof: FR-8 (skippable, editable, directory works with none set), FR-78 (language list). "Practitioners can't see it" must be true: confirm in the data rules before shipping. Options for topics are a draft: have the clinical lead confirm the list and wording.

## Checks

- [ ] Read as a first-time visitor: every line is clear on its own
- [x] Checked against the project's language skill
- [x] Humanizer rewrite pass done on this file
- [ ] Approved
