# How it works

## On the page

### Heading

From first visit to first session

### Subtitle

None

### Body

1. **Tell us what you need.** Answer a few questions about what's on your mind, your language, your schedule and your budget. Skip any you like.
2. **Pick a practitioner.** Read their profile, see their price, and check they're verified.
3. **Book and pay.** Choose a time in your timezone. You'll see the total and the refund rules before you pay.
4. **Meet on video.** Join from your phone or laptop, right here on Wellora. You can message your practitioner between sessions.

### Buttons

- Primary: Find a practitioner
- Secondary: None

## Notes (not shown)

- Job: Show the path in the order the visitor does it, and take the fear out of each step.
- Line budget: heading 1 line, each step title 1 line, step text 2 lines
- Shows when: always, home page
- Visual: four stacked demo cards, one per step, each a small Wellora screen acted out by a pointer (owner sketch, 2026-12-11). Step text sits once: pinned on the left on desktop, inside each card on phones.
- Demo screen words (decorative, in frontend/src/components/how-it-works/): questions "What's on your mind?", "Which language feels easiest?", "When are you usually free?", "What can you spend per session?", then "4 verified practitioners fit what you told us." / "See matches"; profile facts and "Book a session"; "Times in your timezone (WAT, Lagos)", "Full refund if you cancel at least 24 hours before.", "Pay ₦15,500", "You're booked"; "Camera off is fine.", "Join session", and a message "Here's the breathing exercise we just tried. Message me any time." Fees, dates and the refund window are invented examples; check them against real pricing and refund rules before launch.
- Proof: guided preferences, directory, booking, payment, video and chat are all MVP (PRD overview). "Skip any you like" needs the preference questions to be optional; confirm with the build.

## Checks

- [ ] Read as a first-time visitor: every line is clear on its own
- [x] Checked against the project's language skill
- [x] Humanizer rewrite pass done on this file
- [ ] Approved
