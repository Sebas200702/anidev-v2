# Bottom nav (mobile tab bar) + scroll-top FAB

Replaces the site toolbar (floating pill with scroll-top, Play and Prefs) with a mobile tab bar and a scroll-top FAB, and puts the same nav icons in the desktop header.
Branch: claude/youthful-chandrasekhar-fae024. Delivery: ask before commit/push. Runner: vitest. Mockup: https://claude.ai/artifact/8hn54yR7qwH2yzPxqAa7Ei

## Specs

- S1: "en la pagina hay un menu inferior que ahora esta muerto lo unico rescatable que tiene es el scroll to top, asi que me preguntaba si lo mejor seria descartarlo y mirar un rebuild con mas funciones y un diseño mas fiel a el resto de la web?"
- S2: "Tab bar móvil + FAB"
- S3: "implementalo esos iconos aplicaselos al nav de pc tambien"
- S4 (from the approved mockup): the tab bar (below `md`) lists Home, Anime, Manga, Music and Search (opens QuickSearch); the active tab carries a top accent bar and `editorial-ink` label; it hides while scrolling down and returns on scroll up; `MobileBar` (player) stacks above it and drops to the bottom edge while it is hidden. The FAB (scroll-top) shows after one viewport of scroll, carries a 3 px reading-progress rail, sits above the tab bar and `MobileBar` on phones and above the MiniPlayer card from `md`. There is no tab bar from `md`; the header nav is the navigation there.
- S5: Play and Prefs leave the toolbar (the MiniPlayer and `PrefsButton` already own them); no account tab because the header's account/sign-in buttons have no destination yet.

## Tasks

- T1 (S4): pure state: `bottom-nav/state.ts` (hide/show with anchor travel), `isNavTabActive`, `scroll-top/state.ts` (visibility + progress); tests first. Route: inline.
- T2 (S4): `BottomNav` component + `initBottomNav`, CSS vars (`--bottom-nav-lift`, `--bottom-safe`), `MobileBar` offset, body padding. Route: inline.
- T3 (S4): `ScrollTop` component + `initScrollTop`, `--fab-bottom`. Route: inline.
- T4 (S3): shared `NavIcon` + `icon` per `HEADER_NAV` item, rendered in the header nav. Route: inline.
- T5 (S5): remove the old toolbar, `TOOLBAR_PLAY_EVENT`, `use-toolbar-play`, the prefs listener only the toolbar used; keep `OPEN_PREFS_EVENT` if another caller needs it. Route: inline.
- T6: showcase entries, verification gate.

## Log

- L1 (2026-12-14): "en la pagina hay un menu inferior que ahora esta muerto lo unico rescatable que tiene es el scroll to top, asi que me preguntaba si lo mejor seria descartarlo y mirar un rebuild con mas funciones y un diseño mas fiel a el resto de la web?"
- L2: "y para pc que utilidad tendria?" — answer: no tab bar on desktop (header already navigates); only the FAB.
- L3: "has primero un mockup /design" — mockup published, then approved by implementation request.
- L4: "implementalo esos iconos aplicaselos al nav de pc tambien"
