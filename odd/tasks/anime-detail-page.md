# Anime Detail Page

Branch: `feat/anime-detail-page` (from `master` `81238ff`, v0.21.3). Delivery: `ask-on-risk`. Runner: Vitest (`bun run test`), gate `format → check → check:types → test → build`.
Implements the full `/anime/[malId]/[slug]` page from the approved canvas mockup (https://claude.ai/artifact/Sinwv4q23xa9weNLM2nsha, artboard "Anime detail").

## Specs

- **S1 — Content sections (mockup):** hero (banner, poster, title, Japanese title, meta line type · season · status, score), section tabs as anchors (Overview, Characters, Staff, Episodes, Music, Media, Related), synopsis, "Characters & cast" (character + Japanese voice actor), "Staff" (person + positions), "Openings & endings", "Media gallery" (trailer featured + images, filter All / Videos / Images), "Related", and an aside with Information (type, episodes · duration, status, aired, season, studio, source, rating), Genres and Track progress.
- **S2 — User comments on the mockup (verbatim):**
  - "Estos botones de accion los cambiaria por Watch Now , Add to list , Share"
  - "solo el icono" (Share is icon-only)
  - "faltan mas funciones la galeria de media , el staff"
  - "esto va esta stiky scrolla para evitar que esta secion se vea vacia al scrollear" (aside is `position: sticky`)
- **S3 — Action scope (user choice):** "Contenido + Add to list" — "Lo anterior más Add to list funcional contra /api/user/lists (selector de estado; si no hay sesión, redirige a login). Track progress se muestra con el progreso real si el anime está en una lista."
- **S4 — Degradation:** a failing secondary source (characters, staff, media, music) hides its section; it never turns the page into a 503. Only the primary details failure keeps the existing 503 `ServiceUnavailable` behavior.
- **S5 — DTO additions (additive, optional):** expose aired dates, duration, source and rank, and the producer `malId` in the anime-full DTO so the aside can render them.

## Tasks

- [ ] **T1** (S5) — Extend anime-full schema/mapper with `airedFrom`, `airedTo`, `duration`, `source`, `rank`, `producers[].malId`. TDD on mapper/schema. Route: inline.
- [ ] **T2** (S1, S4) — Page loader util `loadAnimeDetailPage` (Promise.allSettled over full/characters/staff/media/music + session-scoped list entry & progress) with tests; wire `[slug].astro`. Route: inline.
- [ ] **T3** (S1, S2) — Presentational components (hero, section nav, synopsis, cast, staff, themes, media gallery, related, info aside) + fixtures + `/showcase` entries + JSDoc; each file ≤150 lines. Route: delegated (writer reason: context backstop, ~800 lines independent of T4).
- [ ] **T4** (S2, S3) — Add to list control (status select, PUT/DELETE `/api/user/lists`, plain script, no framework), Share icon button (Web Share → clipboard fallback), Track progress. Route: delegated in parallel with T3 (disjoint surfaces).
- [ ] **T5** — Verification gate + e2e smoke of the detail route, docs (`docs/specs/`), roadmap checkbox. Route: inline.

## Log

- **L1 (2026-12-08):** User request: "implementa la pantalla de detail" (after approving the mockup canvas and its comments).
- **L2:** Map: `AnimeDetails` component is a stub (banner + poster + h1). `resolveAnimePage` only calls `animeService.getAnimeDetails`. anime-full has titles/score/popularityRank/producers(no id)/relations/music/media/type/episodes/season/rating; aired/duration/source/rank exist only as DB columns. No login page exists in `src/pages` (only `/api/auth/login`). `user_anime_list.anime_id` = `anime.mal_id`.
- **L3 (decision):** "Watch now" is not rendered until a player route exists (no target). Anonymous "Add to list": no login page exists yet, so the control renders a "Sign in to add" state instead of a broken redirect; revisit when a login page lands.
