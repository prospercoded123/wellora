# Design status

Current stage: 4 Direction (references done, waiting on your pick)
Next action: user picks a direction (A, B, C or a mix), then write docs/design/design.md and the design-system page
Waiting on you: pick a visual direction

## Stages
Status: todo, doing, waiting (needs approval), done, skipped (say why)

| # | Stage | Status | Output | Approved on |
|---|---|---|---|---|
| 1 | Idea | done | Scope: all surfaces (public site, client app, practitioner portal, admin). Tone: warm and calm, clear consent | 2026-12-09 |
| 2 | Brief or PRD | done (PRD exists) | prd/ | |
| 3 | Copy (stop) | done | docs/design/copy/ (public 12, client 11, practitioner 4, admin 1, emails 1, legal 1) | 2026-12-09 |
| 4 | Direction (stop) | waiting | docs/design/references/, chosen option recorded in docs/design/design.md | |
| 5 | Design system (stop) | todo | docs/design/design.md, design-system page | |
| 6 | Build | todo | see below | |
| 7 | Mobile | todo | see below | |
| 8 | Check | todo | findings left | |

## Sections
| Section or screen | Copy approved | Built | Mobile checked |
|---|---|---|---|

## Decisions and changes
- 2026-12-09: Mode = full workflow. `frontend/` is empty, no design.md or tokens. Stack per PRD: Next.js App Router, Tailwind, shadcn/ui.
- 2026-12-09: Brand is Wellora. PRD renamed from Eunoia. Docs architecture diagrams still say Eunoia.
- 2026-12-09: Scope is all surfaces, built one section or screen at a time, public site first. Tone: warm and calm with clear, plain-language consent (health data, video, chat, payments).
- 2026-12-09: Voice = mix of Steady Guide and Everyday Naija. Home and marketing get a light Naija touch, labels and emails stay plain (Steady Guide), policy pages are formal. Skill at .agents/skills/wellora-language, linked in .claude/skills. Pidgin lines provisional.
- 2026-12-09: Public copy treated as approved when the user said to move on; all other copy drafted. Placeholders in {braces} and several claims are flagged in each file's notes for legal, clinical and product checks.
- 2026-12-09: Verification is done on NAMMS (owner). Admins can access chat and client details; stored, admin screens not built yet. Copy and voice skill now say so. Design files moved to docs/design/ (copy, design-status); design-system skill paths updated to match.
- 2026-12-09: Owner accepted all open-question suggestions (practitioners see first name, service, time only; deletion cancels and fully refunds upcoming sessions; marketing toggle off by default; reschedule free 24h+ ahead; commission only in the practitioner agreement; name plus profession on cards, photo optional). Added public/12-how-we-rank.md. Copy still needs explicit approval.
- 2026-12-09: Copy approved by the owner. Palette constraint: green, blue and white (SRHIN brand). Logo measured: green #009900, blue #0055AA. PRD updated with an Owner and brand section. SRHIN logo not used on Wellora until SRHIN approves.
- 2026-12-09: Competitor teardown written (5 sites captured; Zocdoc blocked). Contrast verified: #009900 on white is 3.78:1 (large text and graphics only), #0055AA 7.29:1, darker green #00742A 5.95:1.
- 2026-12-09: Owner rejected visual inspiration from competitors ("look vibecoded"). Teardown rewritten to borrow behaviours only; directions to be rebuilt around product decisions (verification record, consent moments, know-before-you-go, calm pacing).
