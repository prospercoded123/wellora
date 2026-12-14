# Wellora design system

Every screen reads colours, type sizes, radius and spacing from this file and the design-system page ([design-system.html](design-system.html)), and nowhere else. Change them here first.

## Direction

Chosen 2026-12-09: a combined system built on product decisions, not style. **The Record** on the public site and profiles (a profile is a verification record). **One Thing at a Time** in onboarding, booking and tests (one question per screen, no urgency). **Know Before You Go** wherever money moves, data is shared or a session starts (one repeated block: what happens next, who sees this, what it costs). Flat white surfaces, SRHIN blue for actions, green only for "checked".

Revised 2026-12-10 from the owner's inspiration (Headspace): the home page is a calm sequence of big rounded colour blocks, one idea per block, in the owner's palette. The hero asks one question with self-selection tiles (One Thing at a Time on the home page). Friendly rounded type (Nunito) and generated illustration of simple rounded characters, never realistic people. App screens stay mostly white, with the block colours as light accents.

Three rules hold everywhere:

1. The green tick means "verified on NAMMS" and is used for nothing else.
2. Every consent is its own step, unticked, with a visible way to say no.
3. Every step that costs money, shares data or starts a session carries the Know Before You Go block in the same place.

## Colour tokens

From SRHIN's logo (green `#009900`, blue `#0055AA`), adjusted for text contrast. 
Two themes (owner, 2026-12-14): **dark is the default**, light is one tap away with the theme button in the header. The values below are the light theme and the fixed colours. Dark overrides these tokens:

| Token | Dark | Light |
|---|---|---|
| --background | #14202E | #FFFFFF |
| --card, --muted | #1A2939 | #FFFFFF, #F6F8FA |
| --border | #3A4A5C | #DDE3E9 |
| --foreground | #FFFFFF | #14202E |
| --muted-foreground | #C9D3DE | #4A5A6A |
| --subtle | #9AA8B8 | #5F6B78 |
| --link | #30AFFF | #0055AA |
| --brand-tint | #16314F | #EAF1FA |
| --accent-tint | #15352B | #EAF6EC |
| --status-danger-tint | #3A2226 | #FCEEEC |
| --positive, --info (icons, small labels) | #C4F7CA, #92EEFF | #00742A, #0055AA |
| --secondary-* (secondary buttons, topic tiles) | white with ink text | ink with white text, aqua icons |
| --wave-1, -2, -3 | sky, aqua, lime | #0055AA, #30AFFF, #2FB98A, drawn flat at 70% |
| --device-shadow, --stack-shadow | black, 50% | ink, 22% and 14% |

New screens use these switching tokens. In light, glass is a white wash with a hairline border. `--block-*` and `--on-ink*` never change; use them only for things that look the same in both themes. Open items: [gaps.md](gaps.md).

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
  /* Block colours (owner's palette, 2026-12-10). Ink text only, never white. */
  --block-sky: #30AFFF;  /* hero and closing block */
  --block-aqua: #92EEFF; /* explaining blocks: how it works, pricing */
  --block-mint: #C4F7CA; /* verification only */
  --block-lime: #D8FFC5; /* privacy and safety */
  /* Hero only (2026-12-10): ink block behind SlicedWaves. White text allowed on it (16:1). */
  --block-ink: #14202E;
  --on-ink: #FFFFFF;
  --on-ink-muted: #C9D3DE;
  --ink-card: #1A2939; /* card surface on ink, verification glow cards (2026-12-11) */
  --brand-highlight: #2A7AD0; /* top of the raised button gradient only */
}
```

Jobs:

- Neutrals carry the interface: white pages, `--muted` for alternating bands and inputs at rest, `--border` for every line.
- `--brand` (blue) is for primary actions, links and focus rings. `--brand-tint` backs the closing call to action and the Know Before You Go block.
- `--accent` (green) means "checked": the verified tick, the verification record, and success states (Confirmed, Paid, Refunded). The tick shape is reserved for verification; success states use a dot and a word.
- Status warning and danger appear only where a state is shown (Awaiting payment, Payment failed, Cancelled).
- Block colours are backgrounds only. Text on them is always `--foreground`; buttons on them are `--brand`. White text never sits on a block colour (white on sky is 2.41:1). `--brand` is never text on `--block-sky`. Links on the sky block are ink, medium weight, underlined.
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
- --foreground on --block-sky: body
- --foreground on --block-aqua: body
- --foreground on --block-mint: body
- --foreground on --block-lime: body
- --brand on --block-aqua: body
- --brand on --block-mint: body
- --brand on --block-lime: body
- --accent on --block-mint: body

Measured with the check script. Block pairs (2026-12-10): ink on sky 6.82, aqua 12.46, mint 13.72, lime 14.92; blue on aqua 5.52, mint 6.08, lime 6.61; green on mint 4.96 to 1. A `--brand` button on `--block-sky` has 3.02:1 against the block, enough for a non-text shape.

## Type

- Heading and body font: Nunito, Google Fonts, SIL Open Font License (owner, 2026-12-10). One family throughout.
- Weights: 400, 500. Titles 400.
- Sizes (desktop / mobile):
  - Display (hero heading): 52 / 36, line height 1.1
  - H1 (page title): 40 / 30
  - H2 (section heading): 30 / 24
  - H3 (card title): 20 / 18, Nunito 500
  - Body: 17 / 16, line height 1.6
  - Small: 14
  - Caption: 12, Nunito 500, used for labels on records

## Spacing

4, 8, 12, 16, 24, 32, 48, 64, 96

Content width 1120px. Reading width 640px. Section padding 96 desktop, 64 mobile.

## Shape

- Corner style: fully rounded. Buttons are pills (owner, 2026-12-10); inputs keep soft 12px corners
- Radius tokens: `--radius-btn` 9999px (buttons), `--radius-input` 12px (inputs), `--radius-tile` 20px (self-selection tiles, chips), `--radius-card` 20px (cards, dialogs, records), `--radius-block` 32px desktop / 24px mobile (home page colour blocks)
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
| Raised | The standard surface for actions, topic tiles and the header nav (owner, 2026-12-10). Replaces flat fills | Quiet skeuomorphic: soft top-lit gradient, thin top-edge highlight, small drop shadow (exception to no-shadow). Blue `.raised` for actions and the active nav pill, white `.raised-light` for tiles and the nav bar; `RaisedButton` | Blue: by intent (Sign up gets arrow-right). Light: none | Brightens slightly on hover | Sign up (blue), Log in (light), Find a practitioner |
| Inline link | Moves within text | Brand text, underline grows | None | Underline grows | Full refund policy |
| External link | Leaves Wellora (Paystack, crisis lines) | Brand text | arrow-up-right | Nudges up-right 2px | Call {crisis_contact} |

States for every type: loading (spinner replaces the icon, width fixed, disabled), disabled (muted fill, still icon, reason nearby), success where it helps (check for 1.5s).

## Background and gradients

Flat. No gradients. Public pages: white page with big rounded colour blocks, 16px apart, inset from the page edge (24px desktop, 12px mobile). Sky opens (hero) and closes (Ready when you are) the page; aqua for how it works and pricing; mint for verification; lime for privacy. Services and FAQ sit on white between blocks so the page breathes. App screens: white, `--muted` bands, `--accent-tint` behind the verification record, `--brand-tint` for the Know Before You Go block.

## Glass

`frontend/src/components/glass/Glass.tsx` is the only way to put a glass background behind content. Plain CSS frosted glass (`.glass` in index.css: 12px backdrop blur, faint white tint, diagonal sheen, bright rim); no SVG refraction (React Bits GlassSurface removed 2026-12-11 for performance). Props: `tone` (`clear` for showcase cards, `frost` for panels that hold text), `radius` (`card`, `tile`, `block`, `pill`). Glass needs light behind it: on the hero, soft sky, aqua and lime glows (blurred discs) sit behind the cards. This is an exception to "no gradients", for the dark hero only (owner, 2026-12-10). Text on glass over ink follows the ink rules (white or --on-ink-muted).

## Motion

| Effect (named) | Where | Duration and easing |
|---|---|---|
| Arrow slide | Continue, Back, Join icons on hover | 180ms ease-out, transform only |
| Plane lift | Send icon on hover | 180ms ease-out |
| Step rise | Each new question in one-at-a-time flows fades in and rises 8px | 220ms ease-out |
| Notch slide | Header pill nav: active item rises into a blue raised (`.raised`) pill with white text and the bar opens a rounded notch around it; both slide to the clicked item | 380ms ease-out (cubic), rAF tween of the SVG path |
| Pill fill | Hero topic tiles on hover and focus: a blue raised circle grows from the bottom centre of the white tile, the label rolls up and a white copy rolls in (after React Bits PillNav fill, owner 2026-12-10) | Grow 550ms cubic-bezier(0.22, 1, 0.36, 1), shrink 360ms cubic-bezier(0.4, 0, 0.2, 1) |
| Edge glow | Verification cards and the hero glass cards (`GlowCard`, `surface="glass"` over Glass), React Bits BorderGlow): the card border and a soft sky glow light up on the side nearest the pointer; sweeps once round the card the first time it scrolls into view, so phones see it too; no sweep under reduced motion (owner, 2026-12-11) | Fade in 250ms ease-out, out 750ms; intro sweep about 4s |
| Timeline draw | Pricing timeline: on first view and on each plan switch, the line draws from the first stop to the last and the stops rise in one by one. Runs down the page on phones. Off under reduced motion (owner, 2026-12-11) | Line 900ms cubic-bezier(0.22, 1, 0.36, 1); stops 420ms, 180ms apart |
| Quick bar | Past the hero, scrolling up slides down a slim white raised pill (`.raised-light`; logo in brand blue, Need help now?, Find a practitioner; on phones logo, crisis icon, menu). Scrolling down tucks it away. Keeps crisis help one tap away all down the page (owner, 2026-12-11) | In 320ms cubic-bezier(0.22, 1, 0.36, 1), fade 200ms |
| Sliced waves | Hero and closing block backgrounds (`BrandWaves`), two ribbons above and below the heading; closing block runs the colours reversed (lime leads) as a bookend; static under reduced motion, paused off screen, no pointer focus on phones | Continuous, speed 0.6 |
| Tile drift | Hero topic tiles on phones (under 640px): one line drifting left forever, list drawn twice for a seamless loop, ends fade. Pauses on touch, hover and focus. A plain swipeable row under reduced motion | 40s per loop, linear |
| Sheet drop | Mobile and tablet menu: an ink sheet drops from the top behind the header row, page dims, links rise in one by one (40ms apart), current page in a raised blue pill, Sign up and Log in at the bottom. Menu bars turn into an X | Open 420ms cubic-bezier(0.22, 1, 0.36, 1), close 280ms ease-in |
| Chat replay | Hero phone, once, the first time it is 40% in view: typing dots, bubbles pop in from their tail corner, the reply is typed key by key, send press, receipts go sent, delivered, read. Finished chat shows at once under reduced motion | Bubbles 260ms cubic-bezier(0.22, 1, 0.36, 1); whole replay about 14s |
| Stack scroll | How it works demo cards (`ScrollStack`, adapted from React Bits): cards pin one below the other as the page scrolls, covered cards shrink 4% and dim; reports the card on top. Page scroll stays native (no wheel smoothing or snapping). Cards sit in a plain column under reduced motion (owner, 2026-12-11) | Scroll-driven, no time easing |
| Demo hand | How it works scenes (`useCursor`): an arrow (a fingertip on touch screens) moves like a hand, fast start, slow landing, off centre, pauses before a press; press shrinks it and a sky ring spreads. Each scene plays while its card is on top, restarts when it comes back, and jumps to its finished screen when covered. Finished screens only under reduced motion | Moves 320 to 1100ms by distance, cubic-bezier(0.25, 0.8, 0.3, 1); press 130ms; ring 420ms ease-out |
| Step swap | How it works left column: the step on top of the stack rises in as the stack moves on; a four-part rail fills in sky | 360ms cubic-bezier(0.22, 1, 0.36, 1) |
| Tab slide | Segmented tabs (`SegmentedTabs`, FAQ audience): a blue raised pill slides and resizes to the chosen tab; the panel below rises in (Step swap) | 380ms cubic-bezier(0.22, 1, 0.36, 1) |
| Answer open | FAQ accordion: one answer open at a time; the row height opens, the plus turns 45° into a close mark inside a blue raised circle | 300ms cubic-bezier(0.22, 1, 0.36, 1) |
| Tick draw | Verified tick draws its stroke once, the first time a record scrolls into view | 400ms ease-out, once per page |

Everything stops under `prefers-reduced-motion`.

## Layout

- Header style: white, 72px, wordmark left; links centre-left (Find a practitioner, How it works, Pricing, For practitioners, Help); right side: "Need help now?" crisis button, Log in, Find a practitioner. On mobile: wordmark, crisis phone icon button, menu.
- Hero (revised 2026-12-10 from the owner's sketch): one ink block (`--block-ink`) holding the header. Header: logo mark and wordmark, the notched pill nav, Log in, and "Need help now?". Under it, the Display heading and subtitle sit centred in the gap between two SlicedWaves ribbons coloured sky, aqua and lime. Below that, two cards: a wide sky card with "Find a practitioner" (Continue button) over the hero illustration, and a narrow aqua card with a phone showing an example private chat (drawn in code). Last, "What would you like to talk about?" with six white tiles and the "Or browse every practitioner" link. Built in `frontend/src/components/Hero.tsx`.
- Section order (owner accepted inspiration guide 2, 2026-12-10): header; 1 hero (sky); 2 verification (mint); 3 meet some practitioners (white, only once real verified practitioners exist; decision on planning it now is open); 4 how it works (aqua); 5 who you can see (white); 6 privacy promise (lime); 7 pricing and refunds (aqua); 8 FAQ (white); 9 for practitioners (one white row); 10 closing (sky); footer. Crisis help, How we verify, How we rank, Pricing, For practitioners, Help and the policy pages are their own pages.
- Section layouts: the drawings in [references/user/inspiration-guide-2.md](references/user/inspiration-guide-2.md) are the starting point. The owner will supply layout references per section during the build; those win over the drawings. Illustrations alternate sides block by block so the page zig-zags.
- Inner public pages (2026-12-14): `PageShell` (header, footer), `PageHero` (title and lead left, illustration right or above on phones), then `PageSection` rows (heading left, content right, split by a thin line). Lists use `NumberedList`, `IconList` or `FaqList`; a second action is `OutlineButton`. Marketing pages may end with the closing block; crisis, help and policy pages don't. Policy pages use `PolicyPage`.
- Auth pages (2026-12-14, owner sketch): `AuthShell`. Desktop: a panel on the left (logo, headline, practitioner strip over the `Scanner` effect in brand blue, sky and aqua) and one centred form on the right. Phones: the form only. No theme button on these screens; they follow the saved theme. Inputs: `--muted` fill, `--border`, `--radius-input`.
- Start pages (2026-12-14, owner idea): `SplitShell` like the auth pages. Desktop left: `ProfilePreview`, a zoomed-in window on the reader's profile (mock tokens) that fills as they answer (effect: Settle in, 520ms) and slides to the section being asked. It says "Only you see this". Layout after the owner's reference: macOS window buttons (`--mac-*`), two headline figures, then tiles (topics, language badges, a week grid for times). Phones: questions only.
- 404 page (2026-12-14, owner reference): sky "4", ring "0", "4"; our blob curled inside the 0 on `--hole`. Effect: Meet in the middle (4s slide in, 0 grows, words rise). Buttons: Go back, Go home.
- App bottom tabs (2026-12-14): Notch slide, as in the header. The current icon sits in a raised blue circle in a dip in the bar, and slides over from the last tab.
- Dashboard (2026-12-14, owner's reference and sketch): `AppShell` with a floating sidebar (pinned, or an icon rail that flows out on hover without moving the page; toggle top left; search with Ctrl K, sections, Tools with Ask Ora, crisis card), line icons (Phosphor Light), a top line with date, notifications and account; phones get a top bar and bottom tabs. Home: greeting, next session beside messages, `SessionCalendar` (a ring on a day shows its state; click for details, right-click to act; one week on phones with an expand button), then practitioners. `--danger` is the red that works on both themes.
- Messages (2026-12-14, owner's reference): two panes (list 320px, open chat); phones show the list, then the chat full screen. Own bubbles `--brand`, theirs a faint fill. On desktop Messages fills the window (`AppShell fill`): full width, thin margins. Clicking the name opens a third pane with the profile (an overlay below 1280px, full screen on phones). Voice notes, no video or attachments. The crisis notice stays under the header.
- Sessions (2026-12-14): a "needs you" strip, the month calendar with a day panel beside it (under it on phones; a click picks the day), then tabs for Upcoming, Past, Regular and Tests. Session pieces shared with Home live in `components/app/sessions/`. The calendar key has four states; a session cut short counts as missed. `--warning` marks it in the needs-you strip. Ratings are five stars (effect: Star spark). Day and time are picked with tiles and pills like the home page booking scene. Session buttons use `smallButton`; Message is an icon at a card's top right.
- Find (2026-12-14, owner's sketch and references): `components/find/FindPractitioners` is shared by `/app/find` and the public `/practitioners`. Search pill with Ask Ora (next in tab order), four filter menus (Support, Language, Available, Fee) and More filters (dialog), then `PractitionerCard` (photo, share, name, tags, rating / next free / fee, book and save), three across.
- Profile and booking (2026-12-14): `/practitioners/:id` and `/app/find/:id` share `ProfileView`; `/app/find/:id/book` is one column (460px): pick service, day tiles and time pills; review with total, refund rule, unticked consent and a 10 minute hold; then Paystack and its result. No card fields on Wellora.
- Signature section: Verification, straight after the hero. Built 2026-12-11 from the owner's sketch on ink, not mint: heading and subtitle top left, then two `GlowCard`s on `--ink-card`. The wider left card holds the NAMMS line, the three things shown on every profile (icon tile in mint, rows split by thin lines) and "See how we verify". The narrower right card holds verification-dark and a one-line promise that every bookable licence is current. Built in `frontend/src/components/Verification.tsx`. On profiles, the record card (checked on NAMMS, date, valid until, profession) sits on `--accent-tint`.
- Dashboard shell: client app is one dashboard with a top bar on desktop and a bottom tab bar on mobile (Home, Find, Sessions, Messages; profile and settings in the avatar menu; see [app-pages.md](app-pages.md), 2026-12-14). Practitioner portal uses a left sidebar (Sessions, Availability, Profile, Earnings, Tests). Admin uses a dense left sidebar with tables.
- One-at-a-time flows (preferences, booking, tests): single column, 560px wide, progress dots at the top, Back on the left and Continue on the right; on mobile the Continue button is full width at the bottom.

## Assets

| Asset | Source | Licence |
|---|---|---|
| Nunito | Google Fonts | SIL OFL 1.1 |
| Illustrations | Generated with the image-generation skill (Codex), in the block palette | Owned; check the engine's terms before launch |
| hero.png (two characters in armchairs) | assets/illustrations/, on --block-sky | As above |
| how-it-works-video.png (video session) | assets/illustrations/, on --block-aqua | As above |
| verification.png (checked licence card) | assets/illustrations/, on --block-mint | As above |
| privacy.png (private room) | assets/illustrations/, on --block-lime | As above |
| closing-welcome.png (welcome at the door) | assets/illustrations/, on --block-sky | As above |
| empty-sessions.png, empty-messages.png | assets/illustrations/, on white | As above |
| talking-armchairs.png (spare: two characters talking, the first style test) | assets/illustrations/, on white or --block-lime; not on sky (a character is #30AFFF) | As above |

Illustration style (owner chose style A, 2026-12-10): flat vector, soft rounded blob characters with tiny calm faces in ink strokes, no outlines, no gradients, no texture, no realistic people. Characters never use the colour of the block they sit on. Generated on white, then made transparent; originals in assets/illustrations/source/.

Dark set (2026-12-10): every illustration has a `-dark` version for dark surfaces. Characters bright sky #30AFFF and aqua #92EEFF; objects teal #2B8CAB, #4FB3CF, #1F6F8B; accents lime and mint; nothing white. Use the `-dark` file on ink or glass, the light file on white or colour blocks. `ThemedIllustration` (frontend/src/components) picks the file from the current theme.

App mockups (2026-12-14): the phone, laptop, How it works scenes, call screen and demo use the `--mock-*` tokens in `index.css` (surface, card, text, muted, frame, accent, positive). Dark values are the original look; light values sit under `[data-theme='light']`. Components use token names only, so a new mockup gets both themes for free. White text on accent, brand and danger fills stays white in both themes.
| photos/practitioner-call.png (realistic practitioner on a video call, generated) | Codex image generation, 2026-12-10. Shown inside the code-drawn laptop (LaptopCall) in the hero | Owned; fictional person, not a real Wellora practitioner. Check the engine's terms before launch |
| video-session-therapist.png (illustration: practitioner on a call, side view) | assets/illustrations/, used on For practitioners, with a `-dark` version (Codex, `gpt-6-luna`, 2026-12-14) | As above |
| verification-dark, privacy-dark, closing-welcome-dark, how-it-works-video-dark, talking-armchairs-dark, empty-sessions-dark, empty-messages-dark (.png) | assets/illustrations/, dark-theme set; same scenes as the light set, same palette as hero-dark | As above |
| hero-dark.png, video-session-dark.png (dark-theme versions: sky and aqua characters, teal #2B8CAB / #4FB3CF furniture, nothing white) | assets/illustrations/, for dark surfaces (hero) | As above |
| Phosphor Icons | phosphoricons.com | MIT |
| SRHIN logo | srhin.org | Not cleared: needs SRHIN approval before use |
| Wellora logo | Owner, 2026-12-10: frontend/src/assets/logo/ (blue W, white W, white W + "ellora"). Header uses wordmark-white.png (cleaned, 72px tall, shown at 26px) on the dark hero; favicon is the blue W (public/favicon.png) | Owned |

## Overrides

None.
