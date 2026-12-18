# App-Wide Title Language Preference

Apply the user's title language preference (`data-title-lang` on `<html>`: `en`, `ja`, or Romaji when unset) across every anime and manga title surface in the app, keeping SSR HTML edge-cacheable via `data-title-en` / `data-title-ja` attributes and `watchCardTitles()`.

## Specs

- **S1** — "vamos a solucionar un bug en las preferenciasdel usuario el lenguaje de los titulos no se aplica"
- **S2** — "es que no se cambia en el detalle del anime"
- **S3** — "deberia cambiarse en toda la app"

## Tasks

- [x] **T1** (S1, S2) — Anime detail page (`AnimeHero`, `RelatedCompact`, `TimelineRow`, `TimelineMainEntry`, `TimelineBranch`, `watchCardTitles` on `anime:tab-swapped` + global mount in `BaseLayout`)
- [x] **T2** (S1, S3) — Home & Auth surfaces (`CarouselItem`, `AnimeCarousel`, `AnimeFeatureBanner`, `AnimeSpotlight`, `HomeDossier`, `AuthArtwork`)
- [x] **T3** (S1, S3) — Manga detail page (`EntityPage`, `EntityHero`, `MangaPage`, `MangaHero`)
- [x] **T4** (S1, S3) — Search, Manga cards & QuickSearch (`MangaCard`, `search-enrichment`, `search-rows`, `SearchBookCard`, `SearchListRow`, `SearchTopResult`, `QuickSearch`)
- [x] **T5** (S1, S3) — Continue shelf & Watch/Player SSR surfaces (`ContinueShelf`, `ContinueCard`, `ParentEntityCard`, `PageBreadcrumb`, `WatchOrderList`)
- [x] **T6** (S1, S3) — People, Artist & Onboarding surfaces (`WorkCard`, `RoleCard`, `CreditRow`, `VoiceRoleCard`, `FavoriteCard`)
- [x] **T7** (S1, S2, S3) — Cache version bumps (`CACHE_VERSIONS` + `CACHE_FINGERPRINTS`) and verification gate

## Log

- **L1** (2026-12-18): User: "vamos a solucionar un bug en las preferenciasdel usuario el lenguaje de los titulos no se aplica" / "es que no se cambia en el detalle del anime" / "deberia cambiarse en toda la app".
- **L2** (2026-12-18): Branched `fix/anime-detail-title-language` from `master` (v0.63.0). Completed T1–T6 across parallel disjoint slices (all focused TDD suites green).
- **L3** (2026-12-18): Full Vitest caught `CACHE_VERSIONS.animeFeature` fingerprint change; bumped 10 affected `CACHE_VERSIONS` entries and updated `CACHE_FINGERPRINTS` + cache-key tests (61 files, 335 tests green).
- **L4** (2026-12-18): Verification on `fix/anime-detail-title-language`:
  - `biome check .`: PASS (5,147 files, 0 errors).
  - `tsc --noEmit --runExternalCode`: 0 errors in touched files (6 pre-existing `TS2307` for missing `@zxcvbn-ts/*` & `nodemailer` in `node_modules`).
  - `vitest run`: 1,208/1,209 unit suites passing (only `password-policy.test.ts` fails on missing `@zxcvbn-ts/language-common`); 64 integration suites skipped.
  - `astro build`: blocked on missing `nodemailer` in `node_modules` (needs `bun install` after switching from `v0.54.3` to `master` `v0.63.0`).
