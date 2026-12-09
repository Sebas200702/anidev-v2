# Anime detail — tabs, bento gallery and image viewer

Objective: wider layout, section tabs as routes (Overview = summary, other tabs = full content), bento media gallery, shared image viewer.
Branch: `feat/anime-detail-page` · Delivery: ask-on-risk · Runner: Vitest (`bun run test`), gate `format → check → check:types → test → build`.

## Specs

- **S1 — Use the screen.** "aprovecha mejor el espacio de la pantalla". The detail page must use the available width better on large screens (container, grids, aside) without overflow at 390px.
- **S2 — Bento gallery.** "has esto un vento grid" (the Media gallery: uniform 4-column tiles today). The gallery becomes a bento grid: tiles of mixed spans by kind (featured trailer/banner large, posters tall, backgrounds wide), dense packing, no holes on the default data, existing All/Videos/Images filter still works.
- **S3 — Image viewer.** "crea un componente de image view busaca la referecia de la v1 donde existia y tenia zoom rotate download y un monton de funciones". Reference: v1 `Sebas200702/AniDev` `src/domains/shared/components/media/image-viewer/*` + `src/domains/shared/hooks/image-viewer/*` (zoom in/out + wheel + pinch, drag pan, rotate left/right, reset, prev/next + arrow keys, ESC close, title, download). Decision (user): vanilla `<dialog>` + `script.ts`, no React. Shared component, opened from gallery image tiles.
- **S4 — Tabs as content.** "en overview es un resumen y en estas seciones es el contenido completo [nav: OVERVIEW CHARACTERS STAFF MUSIC MEDIA RELATED] por lo que tienes que cambiar el contenido". Overview shows a summary of every section with a "View all" link to its tab; each other tab shows that section's complete content. Earlier request still open: "los openings no los comprimes ni los enlazas a ver todos" → the Overview music summary links to the Music tab.
- **S6 — Lazy tabs.** "si obiamente colocale un lazy load que no cargue desde el server". Assumption (interpretation): switching tabs in the page must not do a full server page navigation; the tab's content is fetched on demand on the client (an Astro partial with `export const partial = true`), cached per tab, URL updated with `history.pushState`; a direct hit on `/anime/:malId/:slug/:tab` still server-renders (share/no-JS). The image viewer's script is loaded lazily (dynamic import on first open).
- **S7 — Bento refinement.** "se puede mejorar todavia mas [image: banner cropped square, twin posters side by side]". Tiles follow the image aspect (hero 4×2, posters tall, backgrounds wide, no square crops), interleaved by kind.
- **S8 — Keep scroll on tab change.** "No mantiene el scroll a cambiar de tab". Switching tabs (click, back, forward) keeps the scroll position.
- **S9 — Media rate limit.** "Ahora bien hay un error la api tiende a care en rate limit por las imagenes de al cargar muchas luego dejan de cargar". Decision (user): "Contar solo cache-miss" — the 300/min `/media` budget only counts requests that reach the origin/sharp; cache hits use a separate high ceiling.
- **S10 — Full media tab with type filters.** "que imagenes estan en la galeria y porque filtras las categorias" → "si hazlo" to the proposal: Overview keeps a 9-tile summary; the Media tab loads every asset (not the first 12), revealed in pages client-side (hidden tiles download nothing); chips by type "All · Posters · Backgrounds · Banners · Art & logos · Videos" (only types present); clearart/clearlogo/icon render `object-contain` on a neutral background instead of cropped.
- **S5 — Parallel agents.** "a la par usa varios agentes para las correciones".

### Shared contract (viewer ↔ gallery)

- Any `<a>` with `data-viewer-group="<group>"` is a viewer item; `href` = full-size image (no-JS fallback opens it), optional `data-viewer-title`, `data-viewer-download-name`.
- `<ImageViewer group="<group>" />` (import `@components/image-viewer`) renders one `<dialog>` and binds clicks on that group's anchors; the item list is the group's anchors in DOM order that are currently rendered (filtered-out tiles skipped).
- `AnimeMediaGallery` gains optional `limit?: number` and `viewAllHref?: string` (Overview passes both; the Media tab passes neither).

## Tasks

- [x] T1 — S3, S6 — shared ImageViewer (`src/shared/components/image-viewer/`), helpers TDD, showcase entry · route: delegated writer A (parallel) · commit: bb79e96
- [x] T2 — S2, S3 contract — bento gallery + viewer wiring + `limit`/`viewAllHref` · route: delegated writer B (parallel) · commit: 29ce369
- [x] T3 — S1, S4, S6 — tab routes `/anime/:malId/:slug/:tab`, overview summaries with View all links, full tabs, wider layout · route: delegated writer C (parallel) · commit: 05d5219
- [x] T5 — S7 — bento aspect-aware shapes + interleave + whole-row trimming · route: inline · commit: 29ce369
- [x] T6 — S8 — capture-phase click (done), back/forward without router swap · route: inline · commit: 05d5219
- [x] T7 — S9 — rate-limit only cache misses (Risk: item 2 security guard → independent verifier) · route: delegated writer D · commit: 0862325
- [x] T8 — S10 — full media list, type chips, paged reveal, contained art · route: inline · commit: ba18a89
- [x] T4 — S1–S4 — parent seam check: full gate + DevTools visual pass (1440, 390) · route: inline · commit: — (verification only)

## Log

- **L1 (2026-12-08):** "aprovecha mejor el espacio de la pantalla y a la par usa varios agentes para las correciones [Image #3] has esto un vento grid y crea un componente de image view busaca la referecia de la v1 donde existia y tenia zoom rotate download y un monton de funciones y en overview es un resumen y en estas seciones es el contenido completo [Image #4] por lo que tienes que cambiar el contenido"
- **L2:** v1 found only on GitHub (`Sebas200702/AniDev`, cloned read-only to the session scratchpad). Viewer there: React modal + 7 hooks (~970 lines).
- **L3 (decision, user):** viewer = "Vanilla + <dialog>" (no React island).
- **L4 (route):** Writer trigger (a) holds — three independent units, disjoint surfaces, each several files / 100+ lines, launched together. Same tree; parent owns git and runs the seam check.
- **L5 (2026-12-08, user, mid-turn):** "si obiamente colocale un lazy load que no cargue desde el server" → S6 added (interpretation marked as assumption).
- **L6:** Writers A/B/C returned (A: 26 tests; B: 22 tests; C: 562 anime+shared tests, curl smoke ok). Parent made gallery + viewer scripts document-delegated and idempotent, booted from the tab bar script (partials drop scripts).
- **L7 (user):** "se puede mejorar todavia mas [Image #5]" → S7. RED 3 failing bento tests → GREEN 14. Overview media limit 7 → 9 (hero 8 + 8×2 = 24 cells = whole rows).
- **L8 (user):** "No mantiene el scroll a cambiar de tab" → S8. Root cause: ClientRouter's document click listener runs before ours (registered first) and soft-navigates (scroll 0). Fix: capture-phase listeners (tabs + viewer). Back/forward still swapped by the router — pending.
- **L9 (user):** "Ahora bien hay un error la api tiende a care en rate limit por las imagenes de al cargar muchas luego dejan de cargar" → S9. Evidence: `/media` 300/min/IP counted for every request in middleware; Naruto characters tab = 277 unique images; 429s are not cached. User chose "Contar solo cache-miss (Recommended)".
- L10 (2026-12-08) Bento: tall/wide pairs in bands, a lone poster becomes a 2×2 block, a dense-packing simulator (`packing.ts`) trims to the longest hole-free prefix at 2 and 4 columns. Mobile hero is 2×1. DevTools: Media tab at 1440 is 4 cols × 8 rows with 0 holes; overview at 390 has no holes.
- L11 (2026-12-08) Back/forward: ClientRouter's popstate runs first, so `traversal.ts` swaps only the panel via `astro:before-preparation` (loader) + `astro:before-swap`. Scroll is kept on click and on traverse.
- L12 (2026-12-08) T7 independent verifier: S9 PASS, no blockers. It found that `auth-middleware` was registered twice (integration `addMiddleware` + `src/middleware/index.ts`), which charged every bucket 2×. The integration was removed; live check: 3 requests → `rl:media-hit` = 3. Probes P1/P4/P5/P6/P10 kept as `src/pages/media/__tests__/media-route-miss-budget.test.ts`. Follow-ups (not fixed): a streamed 400 is charged twice; client IP trusts `x-forwarded-for`; 429s are not logged.
- L13 (2026-12-08) Gate: format, check, check:types, test (1593 passed / 68 skipped), build all OK. E2E not run (worktree has no `.env`). `header.astro` and `.atl/` changes are not part of this feature and were left uncommitted.
- **L14 (2026-12-08, user):** "que imagenes estan en la galeria y porque filtras las categorias". Evidence: loader requested `limit: ANIME_DETAIL_MEDIA_LIMIT` (12); Naruto has 88 assets (40 background, 31 poster, 10 banner, 4 clearart, 2 clearlogo, 1 icon). DB: per-anime count p50 3, p99 35, max 263. User: "si hazlo" → S10/T8.
- **L15 (2026-12-08):** T8 done. RED: 5 new tests failed (categories, chips, pages) → GREEN; tail-fold RED → GREEN. Loader limit 12 → 1000 (full list; in-memory slice of the cached list). DevTools Naruto 88 assets: chips All 88 · Posters 31 · Backgrounds 40 · Banners 10 · Art & logos 7; All reveals 21 → 45 → 68 → 88 with 0 holes per page at 1440 and 390 (last page leaves the tail open); 0 images downloaded for hidden tiles; Overview 9 tiles, "View all 88", no Show more. Gate: check (src), types, test 1601 passed / 68 skipped, build OK.
- **L12 (2026-12-08, user):** "elimina esto del overview la idea es que esos filtos solo se vean en la galeria completa" → the gallery builds chips only without `limit`. curl: Overview 4 → 0 chips, Media tab 5. Gate green (1603 tests, build).
- **L13 (2026-12-08, user):** "en la galeria falta la flecha en el view all" → the gallery's hand-made link was dropped; it passes `viewAllHref`/`viewAllLabel` to `DetailSection` like every other section ("View all 88 →", same aria-label).

- 2026-12-08 — User: "añade una trancicion al cambiar de pestaña como que el decorador de la parte de abajo se desplaza al lugar que se selecciono" + "pa que se vea mejor cambia el hover que no sea el mismo que el selected". Shared sliding underline (`indicator.ts`, `--tab-x`/`--tab-w`, static→animated, ResizeObserver, motion-safe only; no-JS keeps per-tab borders). Hover now a faint surface + neutral underline; the accent is reserved for the active tab. Verified in Chrome: bar matches the active tab after click and history back; hover/active/idle computed styles differ.

- 2026-12-08 — User: "tambien añade transicion del contenido de las tabs a la hora de cambiarse un swipe hacia la derecha o izquierda dependiendo de la posicion de la tab". `slide.ts`: WAAPI enter slide (±32px + fade, 280ms) by tab order, used by click and back/forward swaps; skipped on same tab and reduced motion. Verified in Chrome: +32 going right, -32 going left, no horizontal overflow at 1440 or 390, no animation under reduce.
