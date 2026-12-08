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

- [x] **T1** (S5) — Extend anime-full schema/mapper with `airedFrom`, `airedTo`, `duration`, `source`, `rank`, `producers[].malId`; cache key bumped to `anime:full:v2`. TDD on mapper/schema. Route: inline. Commit: `18d7d19`.
- [x] **T2** (S1, S4) — `loadAnimeDetailSections` (allSettled over full/characters/staff/media; music comes inside full) + `getAnimeListState` (user domain) with tests; `[slug].astro` wiring. Route: inline. Commits: `9dec960`, `1d884c8`.
- [ ] **T3** (S1, S2) — Presentational components (hero, section nav, synopsis, cast, staff, themes, media gallery, related, info aside) + fixtures + `/showcase` entries + JSDoc; each file ≤150 lines. Route: delegated (writer reason: context backstop, ~800 lines independent of T4). Commit: `66ad073`.
- [ ] **T4** (S2, S3) — Add to list control (status select, PUT/DELETE `/api/user/lists`, plain script, no framework), Share icon button (Web Share → clipboard fallback), Track progress. Route: delegated in parallel with T3 (disjoint surfaces). Commit: `282b415`.
- [ ] **T5** — Verification gate + e2e smoke of the detail route, docs (`docs/specs/`), roadmap checkbox. Route: inline. Gate/docs done; e2e pending (see L6).

## Log

- **L1 (2026-12-08):** User request: "implementa la pantalla de detail" (after approving the mockup canvas and its comments).
- **L2:** Map: `AnimeDetails` component is a stub (banner + poster + h1). `resolveAnimePage` only calls `animeService.getAnimeDetails`. anime-full has titles/score/popularityRank/producers(no id)/relations/music/media/type/episodes/season/rating; aired/duration/source/rank exist only as DB columns. No login page exists in `src/pages` (only `/api/auth/login`). `user_anime_list.anime_id` = `anime.mal_id`.
- **L3 (decision):** "Watch now" is not rendered until a player route exists (no target). Anonymous "Add to list": no login page exists yet, so the control renders a "Sign in to add" state instead of a broken redirect; revisit when a login page lands.
- **L4:** T1 RED (3 failing mapper tests) → GREEN; full unit suite 1445 passed. T3 + T4 launched as parallel bounded writers (disjoint surfaces: anime components/fixtures/showcase vs user components + shared share-button + showcase composition). Episodes tab omitted: no episodes section or page exists yet.
- **L5:** T3/T4 writers returned; parent fixed one test type error (InfraError arg order) and added the `user` showcase owner. Full aggregate failure also degrades to 503 (it carries the page metadata) — S4 reading: "primary" = details + full. Sticky aside uses `lg:top-32` because the site header is sticky (~100px).
- **L6:** Gate: `format` ok, `check` 0 errors, `check:types` ok, `test` 1509 passed / 68 skipped, `build` complete. E2E (`e2e/ui/anime-detail.spec.ts` added) NOT run: the worktree has no `.env`, so `db:migrate` and the Playwright webServer fail env validation (ZodError). Needs a run where `.env` exists (CI `e2e` job or main checkout).
- **L7 (2026-12-08, user):** "Has la comprovacion visual usando las dev tools hay muchos errores e inconsistencias [image] como esta , la sinopsois no usa la compresion y ver mas, los openings no los comprimes ni los enlazas a ver todos , y en related no usas la danime cards y demas"
- **L8:** DevTools audit (1440 + 390 mobile) found: misaligned hero actions (list message `<p>` with min height), unclamped synopsis, uncompressed themes with double border, related as text cards with case-variant duplicates, duplicated genre/theme chips, `Family, Given` names, initials hidden behind broken portraits, unreadable media labels, unpanelled track progress, mobile overflow from implicit grid columns. Fixed in `e1cdc00` (related → `animeRelatedService` + `AnimeCard`) and `af595c1` (polish). TDD: RED observed for `splitSynopsis`, `partitionThemeRows`, genre dedupe, `formatPersonName`, related service. Themes rows are not linked: no `/music/*` pages exist yet (they would 404); "View all" expands in place. Gate: check 0 errors, types ok, test 1518 passed / 68 skipped, build complete. Remaining: site header overflows at 390px (shell, out of scope, clipped by `#app`). E2E still pending (no `.env` in worktree).
- **L9 (2026-12-08, user):** "no importa deja la pagina lista para las siguientes fases deja todo xomo te dije" → L3 reversed: the hero renders Watch Now first, linking to `/anime/:malId/:slug/watch` (player route of a later phase, 404 until then).
- **L10 (2026-12-08, user):** "no me gusta dejalo cxomo estaba" → the hero logo (fbfc154, proposal A) was reverted; the hero is back to the title-only layout. The mockups stay in the canvas for reference.

- 2026-12-08 — User: "transicion al darle read more". Synopsis clamp moved from `line-clamp-5` to a `5lh` height with a bottom fade (`mask-b-from-40%`) that animates to `auto` via `interpolate-size` (motion-safe, 500ms; no-JS checkbox kept). Verified in Chrome on FMA:B: 130→285→416px open, 416→261→130px close.

- 2026-12-08 — User: "podrias aumentar el uso de iconos e ilustaciones de esta pagina para ver como queda". Tabler icons: one map per section/tab (`detail-section/icons.ts`) used by tab links and section headings (icon tile replaces the accent bar), arrow icon on View all, icon per Information row (`anime-info-aside/constants.ts`), kicker icons and faint oversized watermark illustrations on Information/Genres, faint quote mark behind the synopsis, vinyl icon on OP/ED rows. Exploratory: one commit so it can be reverted whole. Gate green (biome, types, 1603 tests, build).

- 2026-12-08 — User: "en estas seccione prefiero un elemento o una composicion a un incono". Section headings: icon tile replaced by an editorial plate number + accent bar ("Nº 01 ▌ SYNOPSIS"), numbered by tab order (`getDetailSectionNumber`, tested); decorative and aria-hidden. Tabs keep their icons. Score badge got a filled star (e3479b3).

- 2026-12-08 — User: "no me convence, algo mejor" → 5 heading compositions mocked live (A kanji label, B ghost kanji, C registration marks, D hard-shadow block, E diagonal stripe); user: "la b". Section headings now draw the section name in Japanese (`DETAIL_SECTION_JAPANESE`, `getDetailSectionJapanese`, tested) large and faint behind the accent bar + title; aria-hidden, lang=ja. Verified 1440 + 390 (no horizontal overflow).

- 2026-12-08 — User: "has el kangi un poquito mas pequeño". Ghost kanji text-5xl/md:text-6xl → text-4xl/md:text-5xl (60→48px on desktop).

- 2026-12-08 — User: "el icono de el boton add to list esta demaciado pequeño" → "+" text replaced by IconPlus (IconPencil when already in list), label "Add to list" (0a8f3b4). User: "si salen maximo 4 que ocupen todo el ancho" → Related uses 4 equal columns for <=4 titles (`getRelatedGridColumns`, tested) and lifts AnimeCard max-w-60 inside that grid; verified 4×232px filling 976px at 1440.

- 2026-12-08 — User: "ahora rediseñemos este de los personajes primero quiero que aparesca la imagen de el seyu, dale mas peso a las imagens que resalte mas, 2 que en la pestaña de la lista completa pueda elegirse el idioma y aparesca el seyu que corresponde a cada uno de los doblajes". CastCard: full-bleed 3:4 portraits at both ends (character left, voice actor right, hover zoom), voice name under the character. Characters tab: dub-language chips (`getCastLanguages`: Japanese first, then by characters voiced; `pickVoiceActor`, `toCastLanguageId`; tested) driving a delegated `initCastLanguages` (also booted by the tab bar for swapped panels); "Not dubbed" + empty plate when missing. Overview stays Japanese-only. Verified FMA:B: 10 languages, English/Hungarian/French swaps, hidden-language images load lazily (26→51 on switch), 390 no overflow. Gate green (1611 tests). Known: an upstream 503 voice photo shows the browser broken-image glyph over the initial (shared Picture behaviour).

- 2026-12-08 — User: "no me gusta ese rediseño, dame alternativas que se veab mejores y tambien si no hay seyu coloca unknown y un elemento de placeholde en la imagen" → 4 live mockups (A poster + overlapping VA, B diptych, C credits row, D portrait + voice strip); user: "me gusta la a". CastCard is now a 3:4 character poster (role + name over a bottom fade) with the voice actor round portrait (accent ring) pinned to its lower-right corner, language + name beside it; missing VA = "Unknown" + hatched silhouette placeholder (CastPortrait, also for missing character images). Grid 2/3/4 cols (5 at 2xl on the tab); Overview limit 6 → 8 (two full rows of 4). Verified 1440 + 390, Hungarian unknowns, gate green.

- 2026-12-08 — User: "lo unico que no me gusta es que el texto se siente que esta volando ahi". Cast card is now one raised plate (border + surface-raised): poster on top, a footer holding the voice language + name left-aligned, the round VA portrait bridging poster and footer at the right (ring matches the plate).

- 2026-12-08 — User: "el rol del personage no se aprecia bien de ese color revisalo visual mente yo colocaria a la imagen del personage un degradado mas pronunciado y el role de el brand color". Root cause: `plate-label` forced on-surface-subtle (#888) over `text-editorial-ink`. Role is now a solid brand badge (bg editorial-accent #1858cf, neutral-50 text, ~5.8:1); poster fade taller and darker (h-3/4, black → black/75 at 35%).

- 2026-12-08 — User: "el de staff me gusta solo me gustaria que fuera un poquito mas grande y tuviera el detalle del borde gruse en la imagen de brand color". PersonAvatar 56 → 72px with a 3px editorial-accent border; staff names md:text-base, a little more spacing.
