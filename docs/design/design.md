# Wellora design system

Every screen reads colours, type sizes, radius and spacing from this file and the design-system page ([design-system.html](design-system.html)), and nowhere else. Change them here first.

## Direction

Chosen 2026-12-09: a combined system built on product decisions, not style. **The Record** on the public site and profiles (a profile is a verification record). **One Thing at a Time** in onboarding, booking and tests (one question per screen, no urgency). **Know Before You Go** wherever money moves, data is shared or a session starts (one repeated block: what happens next, who sees this, what it costs). Flat white surfaces, SRHIN blue for actions, green only for "checked".

Three rules hold everywhere:

1. The green tick means "verified on NAMMS" and is used for nothing else.
2. Every consent is its own step, unticked, with a visible way to say no.
3. Every step that costs money, shares data or starts a session carries the Know Before You Go block in the same place.

## Colour tokens

From SRHIN's logo (green `#009900`, blue `#0055AA`), adjusted for text contrast. No dark mode at launch.

```css
:root {
  --background: #FFFFFF;
  --card: #FFFFFF;
  --muted: #F6F8FA;
  --border: #DDE3E9;
  --foreground: #14202E;
  --muted-foreground: #4A5A6A;
  --subtle: #5F6B78;
  --brand: #0055AA;
  --brand-hover: #00468C;
  --brand-foreground: #FFFFFF;
  --brand-tint: #EAF1FA;
  --accent: #00742A; /* second brand colour: "checked" only */
  --accent-hover: #005E22;
  --accent-tint: #EAF6EC;
  --status-success: #00742A;
  --status-warning: #8A5300;
  --status-danger: #B3261E;
  --status-danger-tint: #FCEEEC; /* hover behind danger outline buttons */
}
```

Jobs:

- Neutrals carry the interface: white pages, `--muted` for alternating bands and inputs at rest, `--border` for every line.
- `--brand` (blue) is for primary actions, links and focus rings. `--brand-tint` backs the closing call to action and the Know Before You Go block.
- `--accent` (green) means "checked": the verified tick, the verification record, and success states (Confirmed, Paid, Refunded). The tick shape is reserved for verification; success states use a dot and a word.
- Status warning and danger appear only where a state is shown (Awaiting payment, Payment failed, Cancelled).
- SRHIN's logo green `#009900` is 3.78:1 on white. It is not a token; it appears only inside the SRHIN logo if SRHIN approves its use.

## Contrast pairs

- --foreground on --background: body
- --foreground on --muted: body
- --muted-foreground on --background: body
- --muted-foreground on --muted: body
- --subtle on --background: body
- --brand-foreground on --brand: body
- --brand-foreground on --brand-hover: body
- --brand on --background: body
- --brand on --brand-tint: body
- --accent on --background: body
- --accent on --accent-tint: body
- --brand-foreground on --accent: body
- --brand-foreground on --accent-hover: body
- --status-danger on --status-danger-tint: body
- --status-warning on --background: body
- --status-danger on --background: body

Measured 2026-12-09 with the check script: 16.46, 15.46, 7.09, 6.66, 5.44, 7.29, 9.31, 7.29, 6.41, 5.95, 5.35, 6.33, 6.54 to 1.

## Type

- Heading font: Fraunces, Google Fonts, SIL Open Font License. Weight 400, optical size axis on.
- Body font: Figtree, Google Fonts, SIL Open Font License. Weights 400 and 500.
- Weights: 400, 500. Titles 400.
- Sizes (desktop / mobile):
  - Display (hero heading): 52 / 36, line height 1.1
  - H1 (page title): 40 / 30
  - H2 (section heading): 30 / 24
  - H3 (card title): 20 / 18, Figtree 500
  - Body: 17 / 16, line height 1.6
  - Small: 14
  - Caption: 12, Figtree 500, used for labels on records

## Spacing

4, 8, 12, 16, 24, 32, 48, 64, 96

Content width 1120px. Reading width 640px. Section padding 96 desktop, 64 mobile.

## Shape

- Corner style: fully rounded (soft corners, not pills)
- Radius tokens: `--radius` 12px (buttons, inputs, chips), `--radius-card` 16px (cards, dialogs, records)
- Shadows: none at rest. One shadow only on dialogs and the mobile bottom sheet (`0 8px 32px rgba(20,32,46,.12)`). Never on hover.

## Icons

- Library, family and style: Phosphor Icons, Regular weight (1.5px stroke, rounded joins match the 12px corners). 16px on buttons, 20px in lists, 24px in empty states.
- Licence or credit: MIT, https://phosphoricons.com
- Brand logos from: Simple Icons (CC0) if ever needed; Paystack's own badge from Paystack's brand kit.
- shadcn/ui imports Lucide by default: swap every import to `@phosphor-icons/react`.

## Buttons

Derived from the copy files. One Button component takes the type; screens never choose the icon.

| Type | Used for | Look | Icon | Icon motion | Example label |
|---|---|---|---|---|---|
| Continue | Next step in a flow or page | Filled brand | arrow-right | Slides right 4px | Find a practitioner, Next, Book a session |
| Pay | Commits money | Filled brand, full width on mobile | lock-simple | None; label carries the amount | Pay ₦15,000 |
| Join | Enters a video session | Filled brand | video-camera | Nudges right 2px | Join session |
| Send | Sends words to a person | Filled brand | paper-plane-right | Lifts 2px up-right | Send, Send request, Send report |
| Secondary | The other path | Outline, ink text | Same family, by intent | By intent | How we verify, See practitioner rates |
| Back | Returns to the last place | Ghost | arrow-left | Slides left 4px | Back, Go back |
| Add | Creates a slot or block | Outline | plus | Turns 90 degrees | Add hours, Block time |
| Destructive | Cancels, deletes, withdraws | Danger outline at rest, danger fill only in the confirm dialog | x-circle or trash | None | Cancel session, Delete my account, Withdraw consent |
| Keep | The safe choice beside a destructive one | Filled brand | None | None | Keep session, Keep my account, Keep it |
| Dismiss | Leaves without acting | Text | None | None | Not now, Skip |
| Retry | Recovers from an error | Secondary | arrow-clockwise | Turns once on click | Try again |
| Download | Saves a file | Secondary | download-simple | Drops 2px | Download certificate |
| Withdraw money | Practitioner payout | Filled brand | bank | None | Withdraw ₦48,000 |
| Approve | Admin decision | Filled accent (green) | check | None | Approve |
| Crisis | One tap to crisis help, header and chat | Outline ink, never red | phone | None | Need help now? |
| Inline link | Moves within text | Brand text, underline grows | None | Underline grows | Full refund policy |
| External link | Leaves Wellora (Paystack, crisis lines) | Brand text | arrow-up-right | Nudges up-right 2px | Call {crisis_contact} |

States for every type: loading (spinner replaces the icon, width fixed, disabled), disabled (muted fill, still icon, reason nearby), success where it helps (check for 1.5s).

## Background and gradients

Flat. No gradients. White page; alternate sections on `--muted`. `--accent-tint` sits only behind the verification record. `--brand-tint` backs the closing call to action and the Know Before You Go block.

## Motion

| Effect (named) | Where | Duration and easing |
|---|---|---|
| Arrow slide | Continue, Back, Join icons on hover | 180ms ease-out, transform only |
| Plane lift | Send icon on hover | 180ms ease-out |
| Step rise | Each new question in one-at-a-time flows fades in and rises 8px | 220ms ease-out |
| Tick draw | Verified tick draws its stroke once, the first time a record scrolls into view | 400ms ease-out, once per page |

Everything stops under `prefers-reduced-motion`.

## Layout

- Header style: white, 72px, wordmark left; links centre-left (Find a practitioner, How it works, Pricing, For practitioners, Help); right side: "Need help now?" crisis button, Log in, Find a practitioner. On mobile: wordmark, crisis phone icon button, menu.
- Hero: left-aligned, Display heading on two lines, subtitle, Continue + Secondary buttons, then mood chips ("Not sure where to start?"). Right column: a sample verification record card, labelled as an example until real practitioners exist. No photos of people in distress, no stock.
- Section order: header, hero, how it works, verification, services, pricing, privacy promise, FAQ, closing call to action, footer. Crisis help and How we rank are their own pages.
- Signature section: Verification. The record card (checked on NAMMS, date, valid until, profession) sits on `--accent-tint`, with the four checks listed beside it.
- Dashboard shell: client app uses a top bar on desktop and a bottom tab bar on mobile (Find, Sessions, Messages, Settings). Practitioner portal uses a left sidebar (Sessions, Availability, Profile, Earnings, Tests). Admin uses a dense left sidebar with tables.
- One-at-a-time flows (preferences, booking, tests): single column, 560px wide, progress dots at the top, Back on the left and Continue on the right; on mobile the Continue button is full width at the bottom.

## Assets

| Asset | Source | Licence |
|---|---|---|
| Fraunces | Google Fonts | SIL OFL 1.1 |
| Figtree | Google Fonts | SIL OFL 1.1 |
| Phosphor Icons | phosphoricons.com | MIT |
| SRHIN logo | srhin.org | Not cleared: needs SRHIN approval before use |
| Wellora wordmark | To be designed (set in Fraunces for now) | Owned |

## Overrides

None.
