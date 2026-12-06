# 0017. Design language: a late-night cartoon game show

- **Status:** Accepted (owner, 2026-12-06)
- **Date:** 2026-11-26

## Context
Two very different screens (a TV across the room, a phone in one hand) and players from 3 to adult need one
look. More games will reuse it. The owner asked for a UI/UX and branding guide, plus mockups (2026-11-26).

## Decision
Adopt [docs/design/design-guide.md](../design/design-guide.md) as the design language. Its main points:
- A **dark stage** always on the TV and phones, with a spotlight yellow for the main action. Light mode exists only on `/admin`.
- **Flat, chunky cartoon game-show components**: ink outlines and hard offset shadows on anything you can press.
- **Answer slots carry colour and shape** (star, heart, moon, bolt), so colour is never the only signal. The look is deliberately
  unlike other party games' answer grids.
- **Type:** Bricolage Grotesque for display, Atkinson Hyperlegible Next for everything you read, self-hosted.
- **The TV shows, the phone acts.** The question lives on the TV, and the phone shows only what you tap.
- **Ten-foot rules** on the TV (32 px minimum, D-pad focus rings) and toddler rules for the Little seat (ADR 0009).
- The tokens in the guide are the CSS custom property names in `apps/web/src/styles/tokens.css`.

The mockups in [docs/design/mockups/](../design/mockups/index.html) are drawn from the guide. Where they made a
choice the guide didn't, the mockup page lists it for the owner to accept or reject.

## How the build follows it (2026-12-06)
- **Tokens are the only place a colour is named.** `apps/web/src/styles/tokens.css` holds the stage colours and the admin
  page's `--a-*` light/dark set (admin dark mode reuses the stage colours). Snake Manor keeps its own `--sm-*` palette in
  the `:root` block of `games/snakes/snakes.css`, because it is a deliberately different look (design guide §8); every
  rule below that block uses those tokens. Tints use `color-mix()` on a token rather than a new hex.
- **Shared components** live in `apps/web/src/ui/kit.tsx`: `Button` (`look="press"` for the game's outlined button,
  `look="admin"` for the admin page; `tone` primary or danger), `Card` (admin panel) and `State` (loading, error and
  empty, one look on every admin screen). New screens use these instead of hand-written classes.
- **Allowed exceptions**, where a CSS variable can't reach: SVG art data (the blob avatars' eye whites, the coats of
  arms' heraldic tinctures in `games/snakes/arms.tsx`, a few Snake Manor drawings), the QR code (drawn on a canvas by
  a library) and the static `public/favicon.svg`. Each repeats token values rather than inventing new colours.
- The favicon is the grin on the stage colour.

## Consequences
- Every game gets the look for free through the shared components.
- The always-dark TV is a deliberate limit: no daytime light theme for the show.

## Alternatives
A light, kid-pastel look: wrong for the host's attitude and for grown-up nights. A different look per game: no brand.

## Where it lives
`docs/design/`, `apps/web/src/styles/tokens.css`, `apps/web/src/ui/kit.tsx` (components), `apps/web/src/ui/art.tsx` (art).
