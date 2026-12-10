# My inspiration notes

One block per reference. See inspiration-guide.md for the format.

## headspace/home-desktop.png (captured 2026-12-09, in ../headspace/)
Section: Hero and most of the home page
Source: https://www.headspace.com/
Like: self-selection tiles ("What kind of help are you looking for?"), big rounded colour blocks, illustration or characters instead of photos, friendly rounded type
Don't like: not stated yet
Paired with: the "One Thing at a Time" idea for the hero and home page (owner, 2026-12-10)

## Palette reference (owner, 2026-12-10)
Colours: #30AFFF, #92EEFF, #D8FFC5, #C4F7CA
Like: bright, light, Headspace-like blocks in blue and green

## 01-hero-layout-sketch.png (owner, 2026-12-10)
Section: Header and hero
Layout as drawn:
- Header: a pill-shaped nav (active "HOME" pill highlighted) in a wide bar. Owner wants the pill nav "button effect" from a React Bits-style Pill Nav (active item sits in a notched pill that slides between items; reference thumbnail shows a bottom bar with a green active circle in a cut-out).
- Top of hero: a small round element (logo) and a long pill (search or nav) above.
- Hero visual: headline text over the SlicedWaves animated background (see 02).
- Below the visual: two cards side by side. Left, wide: illustration with a "Try Now" button. Right, narrow: a mobile screen (phone mockup of the app).
- Under the cards: "What would you like to talk about?" with a row of five or six tiles; an arrow from the tiles points down (into the guided flow).
Open questions: the sketch is on a dark canvas; confirm whether the hero is dark or stays on the sky block. "Try Now" label would need a copy change (approved hero has no button).

## 02-hero-sliced-waves.png (owner, 2026-12-10)
Section: Hero background
Source: React Bits <SlicedWaves /> (TypeScript + Tailwind), integration notes in frontend/temp/sliced-waves.txt
Like: the glowing vertical sliced ribbons with mouse interaction
Note: default colours (#ffd9a8, #ff5fa2, #5b8cff) must be remapped to Wellora tokens (sky, aqua, mint, lime, blue). Respect prefers-reduced-motion (static frame). Check performance on low-end phones and weak connections (PRD target users).

Also in frontend/temp/: profile-card.txt (another React Bits component, not yet reviewed).
