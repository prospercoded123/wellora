# Handoff: Wellora design system, ready to build the home page

Date: 2026-12-10

## Goal

Design and build Wellora's UI with the `design-system` skill. Stages 1 to 5 are done and approved; stage 6 (build) starts with the header and hero.

## Where things live

- Progress and the full decisions log: `docs/design/design-status.md` (read first).
- Tokens, rules, buttons, layout: `docs/design/design.md`. Approved page: `docs/design/design-system.html`.
- Home page structure (accepted): `docs/design/references/user/inspiration-guide-2.md`.
- Approved copy: `docs/design/copy/` (public, client, practitioner, admin, emails, legal).
- Voice: `.agents/skills/wellora-language/SKILL.md` (linked in `.claude/skills/`); `AGENTS.md` says to use it with `humanizer`.
- Illustrations (transparent, trimmed): `docs/design/assets/illustrations/`, originals in `source/`.
- Owner's references and notes: `docs/design/references/user/` (`notes.md`, hero sketch, SlicedWaves).

## Changed this session (uncommitted, preserve as is)

- `docs/design/design.md`, `design-system.html`, `design-status.md`: Nunito, block palette, tiles, illustrations, home page order.
- `docs/design/copy/public/02-hero.md`, `05-services.md`, `10-final-cta.md`; new `13-for-practitioners.md`.
- Illustrations re-cut and trimmed; new `previews/who-you-can-see.html`; `references/user/inspiration-guide-2.md`, two hero reference images, `notes.md`.
- `frontend/` is untracked and holds only `temp/` (React Bits integration notes: `sliced-waves.txt`, `profile-card.txt`).
- Outside the repo: the global `design-system` skill now has a required "your inspiration" stop (4b) and keeps all design files under `docs/design/`; `image-generation` skill notes codex sandbox and parallel-run fixes.

## Decisions

- Brand is Wellora (PRD renamed from Eunoia); administered by SRHIN; verification on NAMMS.
- Palette: blocks sky #30AFFF, aqua #92EEFF, mint #C4F7CA (verification only), lime #D8FFC5; buttons #0055AA; ink #14202E. No white text on blocks; links on sky are ink, underlined.
- Nunito 400/500 only. Phosphor icons. Radii 12 / 20 / 32 (24 on mobile). No gradients.
- Illustration style A (flat rounded characters); never on a block of their own colour.
- Home page order: hero, verification, (meet practitioners later), how it works, who you can see, privacy, pricing, FAQ, for practitioners, closing.
- Admins can access chat; copy says so. Practitioners see client first name, service, time only.
- No visual inspiration from competitors; owner supplies layouts per section and they win over the guide's drawings.

## Errors and fixes

- Parallel codex runs saved the same image three times - shared cwd - recovered originals from `~/.codex/generated_images/` and gave each run its own folder.
- Knockout cleared near-white shapes - tolerance too loose - reran at tolerance 3 (script in session scratchpad, not in the repo).

## Verified

- `design-system.html` rendered at 1440px and 375px with playwright-cli: no sideways scroll, blocks stack on mobile.
- `check.mjs`: remaining raw colours are only in `docs/architecture-diagrams/` and throwaway `docs/design/previews/`.
- No app code exists yet; nothing built or tested.

## Next

1. Ask the owner about the hero sketch (`references/user/01-hero-layout-sketch.png`, notes in `notes.md`): is the hero dark or on the sky block; does "Try Now" replace the tiles-first hero (copy change); what goes in the phone mockup; should SlicedWaves colours map to the block palette.
2. Scaffold the Next.js app per `prd/02-tech-stack.md` (pnpm, Turborepo, `apps/web`, Tailwind, shadcn/ui with Phosphor); put tokens in global CSS; move the design-system page to a `/design-system` route.
3. Build the header (pill nav effect the owner asked for) and hero, one section at a time, then mobile.
4. Open: plan "Meet some practitioners" now or after the pilot; Pidgin line review; crisis contacts (GW-4); legal review of consent (GW-1).
