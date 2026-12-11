# Design status

Current stage: 6 Build (home page)
Next action: owner reviews the header and hero in frontend/ (npm run dev), then the verification section
Waiting on you: review of header and hero, the new hero copy (button, example chat); "Meet some practitioners" now or after pilot

## Stages
Status: todo, doing, waiting (needs approval), done, skipped (say why)

| # | Stage | Status | Output | Approved on |
|---|---|---|---|---|
| Header and hero | needs review (new lines) | waiting | rough pass only |
| 1 | Idea | done | Scope: all surfaces (public site, client app, practitioner portal, admin). Tone: warm and calm, clear consent | 2026-12-09 |
| 2 | Brief or PRD | done (PRD exists) | prd/ | |
| 3 | Copy (stop) | done | docs/design/copy/ (public 12, client 11, practitioner 4, admin 1, emails 1, legal 1) | 2026-12-09 |
| 4a | Competitor references | done | docs/design/references/teardown.md (behaviours only, by owner's choice) | 2026-12-09 |
| 4b | Your inspiration (stop) | done | docs/design/references/user/ | |
| 4c | Direction (stop) | waiting (revising) | combined system recorded in docs/design/design.md | 2026-12-10 |
| 5 | Design system (stop) | done | docs/design/design.md, design-system page | 2026-12-10 |
| 6 | Build | doing | see below | |
| 7 | Mobile | todo | see below | |
| 8 | Check | todo | findings left | |

## Sections
| Section or screen | Copy approved | Built | Mobile checked |
|---|---|---|---|

## Decisions and changes
- 2026-12-09: Mode = full workflow. `frontend/` is empty, no design.md or tokens. Stack per PRD: Next.js App Router, Tailwind, shadcn/ui.
- 2026-12-09: Brand is Wellora. PRD renamed from Eunoia. Architecture diagrams renamed to Wellora on 2026-12-10.
- 2026-12-09: Scope is all surfaces, built one section or screen at a time, public site first. Tone: warm and calm with clear, plain-language consent (health data, video, chat, payments).
- 2026-12-09: Voice = mix of Steady Guide and Everyday Naija. Home and marketing get a light Naija touch, labels and emails stay plain (Steady Guide), policy pages are formal. Skill at .agents/skills/wellora-language, linked in .claude/skills. Pidgin lines provisional.
- 2026-12-09: Public copy treated as approved when the user said to move on; all other copy drafted. Placeholders in {braces} and several claims are flagged in each file's notes for legal, clinical and product checks.
- 2026-12-09: Verification is done on NAMMS (owner). Admins can access chat and client details; stored, admin screens not built yet. Copy and voice skill now say so. Design files moved to docs/design/ (copy, design-status); design-system skill paths updated to match.
- 2026-12-09: Owner accepted all open-question suggestions (practitioners see first name, service, time only; deletion cancels and fully refunds upcoming sessions; marketing toggle off by default; reschedule free 24h+ ahead; commission only in the practitioner agreement; name plus profession on cards, photo optional). Added public/12-how-we-rank.md. Copy still needs explicit approval.
- 2026-12-09: Copy approved by the owner. Palette constraint: green, blue and white (SRHIN brand). Logo measured: green #009900, blue #0055AA. PRD updated with an Owner and brand section. SRHIN logo not used on Wellora until SRHIN approves.
- 2026-12-09: Competitor teardown written (5 sites captured; Zocdoc blocked). Contrast verified: #009900 on white is 3.78:1 (large text and graphics only), #0055AA 7.29:1, darker green #00742A 5.95:1.
- 2026-12-09: Owner rejected visual inspiration from competitors ("look vibecoded"). Teardown rewritten to borrow behaviours only; directions to be rebuilt around product decisions (verification record, consent moments, know-before-you-go, calm pacing).
- 2026-12-10: Direction chosen: combined system (The Record, One Thing at a Time, Know Before You Go). design.md written; design-system page built as a standalone file (frontend has no routing yet; becomes the /design-system route once the Next.js app exists). Checked at 1440px and 375px, no horizontal overflow.
- 2026-12-10: Owner wants to collect style inspiration before agreeing on layout. Design-system approval on hold until then.
- 2026-12-10: Stage 4b (owner's own inspiration) was skipped by mistake. Skill updated so it is a required stop. Nothing undone: tokens, rules and components stay; the visual layer (type, spacing, section treatment, imagery) will be revised from the owner's references. Save them in references/user/.
- 2026-12-10: Owner inspiration: Headspace (self-selection tiles, big rounded colour blocks, illustration, rounded type), with One Thing at a Time for the hero and most of the home page.
- 2026-12-10: Owner proposed palette #30AFFF, #92EEFF, #D8FFC5, #C4F7CA. Measured: none can carry white text (white on #30AFFF 2.41:1); ink #14202E passes on all (6.8 to 14.9:1); SRHIN blue #0055AA passes on aqua, lime, mint (5.5 to 6.6:1) but not as text on sky. Proposed use: block colours with ink text, buttons stay #0055AA. Illustrations to be generated with the image-generation skill (owner).
- 2026-12-10: Heading and body font: Nunito (owner). Colour jobs accepted: sky = hero and closing block, aqua = explaining blocks, mint = verification only, lime = privacy and safety, #0055AA = buttons and links, ink = text, white = app surfaces.
- 2026-12-10: Copy change: hero main action becomes the self-selection question "What would you like to talk about?" with six tiles (from client/02-preferences); "Find a practitioner" becomes a text link under them. Update copy/public/02-hero.md when the hero is built. design.md revised for Nunito, block palette, radii and hero.
- 2026-12-10: Illustration style A chosen. Seven illustrations generated and made transparent (hero, how it works, verification, privacy, closing, two empty states); preview in previews/illustrations.html. Privacy regenerated once to remove off-palette beige.
- 2026-12-10: Owner accepted inspiration guide 2 as the home page structure (guide 1 kept); section layouts to come from the owner during the build. Copy updated: public/02-hero (question and tiles), 05-services (Who you can see), 10-final-cta (Naija line moved here), new 13-for-practitioners. design-system.html moved to Nunito, block colours, tiles and illustrations; illustrations trimmed of empty margins. Checked at 1440px and 375px, no sideways scroll.
- 2026-12-10: Design-system page approved by the owner. Owner supplied hero layout sketch and SlicedWaves (React Bits) background reference; saved in references/user/ with notes. Pill nav effect wanted for the header.
- 2026-12-10: Frontend set up in frontend/ as Vite + React + TypeScript + Tailwind v4 (owner: React, not Next.js; repo uses frontend/ and backend/ with npm, not the PRD's pnpm apps/web). Tokens in frontend/src/index.css. Phosphor icons, Nunito via @fontsource.
- 2026-12-10: Hero built from the owner's sketch. Hero is an ink block (new token --block-ink) so the SlicedWaves glow reads; waves recoloured sky, aqua, lime. Header uses a notched pill nav from the owner's reference. Illustration card gets "Find a practitioner" in place of the sketch's "Try Now" (approved label). Phone shows an example chat drawn in code. Checked at 1440px and 375px, no sideways scroll.
- 2026-12-10: Owner revisions to header and hero: hero is full-bleed (no radius, no inset; overrides the inset-block rule for the hero only). Header smaller (wordmark 19px, Log in and crisis button 14px). Nav bar hugs its links and sits centred; the notch cuts into the bar end for the first and last items. Active pill is --brand with white text (owner wanted white; white on sky is 2.41:1, on brand 7.29:1). Full nav from 1024px (crisis button is icon-only below 1150px); menu button below 1024px.
- 2026-12-10: Log in moved from the header to a secondary outline button (sign-in icon) under the hero subtitle (owner). Still in the mobile menu. Wave area made taller (600px) so heading, subtitle and button sit between the ribbons.
- 2026-12-10: Buttons fully rounded (pill) via --radius-btn 9999px (owner); inputs stay 12px. Crisis button narrowed (13.5px text, tighter padding).
- 2026-12-10: Hero cards moved from sky and aqua blocks to glass (owner). Reusable Glass component wraps React Bits GlassSurface (from frontend/temp/glass-surface.txt); soft sky, aqua and lime glows behind the cards give the glass something to bend (gradient exception, hero only). Phone frame got a faint rim so it reads on glass. Open: illustration white fringe shows on dark; re-cut hero.png or make a dark-ready version.
- 2026-12-10: Performance fix: glass refraction plus the animated waves dropped the hero to ~11 fps (measured). Glass is now frosted by default (60 fps); refraction is opt-in via `refract` and documented as unsafe near animation.
- 2026-12-10: Owner wants one realistic human in the hero (like Headspace's man in a phone): exception to "no realistic people" for the hero laptop only. Generated a fictional Nigerian woman psychologist (photos/practitioner-call.png); laptop and call controls drawn in code (LaptopCall). The armchairs illustration sits beside the laptop. Illustration video-session-therapist.png generated and kept spare. hero.png re-cleaned (white fringe removed). Images served as WebP (805 KB down to 55 KB and 60 KB).
- 2026-12-10: Hero card layout: laptop in the centre, armchairs illustration small on the left, practitioner-on-a-call illustration small on the right, both tucked against the laptop base. On phones the laptop sits above the two illustrations side by side.
- 2026-12-10: Video card gets a heading and line (copy/public/02-hero.md, needs approval). Laptop larger; illustrations overlap its sides; illustrations hidden on phones.
- 2026-12-10: Phone redrawn in a dark app theme (ink screen, titanium frame, side buttons, status icons, photo avatar with online dot, read ticks); words unchanged. Laptop enlarged again (~90% of the card).
- 2026-12-10: Dark-theme illustrations generated for the dark hero (hero-dark, video-session-dark): luminous sky/aqua characters, mid-teal furniture, nothing white. Light versions kept for light surfaces. Open question: is the whole site going dark? design.md still describes a white page with colour blocks.
- 2026-12-10: Dark versions made for all illustrations (verification, privacy, closing-welcome, how-it-works-video, talking-armchairs, empty-sessions, empty-messages), originals in source/. Light set kept.
- 2026-12-10: Owner logos added. Header shows the white W + "ellora" wordmark (26px tall); favicon is the blue W.
- 2026-12-11: Verification section built on ink from the owner's sketch (two glow cards, left wider), replacing the mint block. New token --ink-card #1A2939; new motion Edge glow. New subheading "Checked again every year" needs approval. The open dark-site question now covers this section too.
- 2026-12-11: Verification right card simplified (owner: too much process detail for a nervous first-time client). Now "Always up to date" / "You can only book someone whose licence is current." Re-check and lapse details move to the How we verify page.
- 2026-12-11: Edge glow added to the two hero glass cards. Glass rebuilt as plain CSS frosted glass (GlassSurface and its SVG refraction removed, same look, 37 KB less JS).
- 2026-12-11: Meet some practitioners built (owner's sketch): heading, position dashes, a row of four ProfileCards (React Bits, 3D tilt removed, foil and glare kept), More steps the row and becomes See all at the end. Four generated portraits of fictional people (2 women, 2 men) in assets/photos/practitioners/; sample data in frontend/src/data/samplePractitioners.ts. Must be replaced by real verified practitioners before launch. Copy in copy/public/14-meet-practitioners.md needs approval.
- 2026-12-11: Who you can see rebuilt lean (owner: the two-row layout repeated How it works, which the owner is building). Heading, subtitle, then a drifting row of five GlowCards: Psychologist and Occupational therapist lead (aqua and lime icon tiles, Find links), then Online tests, Regular sessions, Private chat. New motion Card drift. Sits after How it works.
- 2026-12-11: Who you can see replaced by "Not sure who to see?": two GlowCards, psychologist and occupational therapist, each with one line and a Find link. Cut as repeated elsewhere: the verified subtitle (verification, practitioners), private chat (hero phone), regular sessions (pricing), the drifting row and Card drift motion. Online tests have no home yet: FAQ or pricing until the feature is confirmed.
- 2026-12-11: How it works built on ink from the owner's sketch: left column pins (label, heading, illustration, the step on top with a rail, Find a practitioner); right, four demo cards stack as you scroll (Stack scroll). Each card is a small Wellora screen acted out in code by a Demo hand: guided questions in a chat (one skipped), matches and a profile, booking with total and refund rule then pay, joining a video session with a message. Owner chose code over generated video. Step text shows once: left on desktop, inside each card on phones and under reduced motion. Example fees and dates are invented for the demo (owner: MVP, fine for now). Call scene reuses the hero call photo (owner). Open: continuity, steps 2 and 3 book Ibrahim Bello but the call shows Dr Bello (the hero's woman psychologist).
