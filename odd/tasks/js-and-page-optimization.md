# JS & Full-App Performance Optimization

Reduce transfer size (MB) and improve load/response speed across all 18 pages of AniDev v2, starting with JavaScript elimination/deferral followed by client/edge caching, media AVIF, per-page HTML/DOM/LCP optimization, CSS splitting, and SSR waterfalls.

## Specs

- **S1 (User Goal)**: Reduce transfer megabytes and improve load and response speed across all pages of the app, guided by `.opencode/skills/anidev-performance`.
- **S2 (Order)**: Start with JavaScript optimization (bundle/hydration deferral + Zero-JS HTML/CSS replacements, including CSS-only `ScrollTop`), then optimize all pages and client-side caching.
- **S3 (Budgets — `anidev-performance`)**:
  - Cold origin render: `<= 150 ms` app, `<= 50 ms` db, `<= 10` queries per render.
  - Core Web Vitals: `LCP <= 2.5 s`, `CLS <= 0.1`, `INP <= 200 ms`.
  - Client budget (`client-budget.json`): `maxReactRuntimeChunks <= 1`, `maxTotalGzip <= 702000` (goal: reduce substantially).
  - Public pages stay edge-cacheable; images use `Picture` + `mediaWidthsUpTo` + explicit sizes + `loading="lazy"` below the fold; Zero-JS by default.
- **S4 (Verification)**: Every slice verified with `biome check` + `check:types` + `vitest run` + `astro build`; final 18-page Lighthouse mobile re-benchmark against baseline (`master` `384172c0`, avg Perf 76.4, avg raw transfer 1.72 MB, 0/18 passing LCP <= 2.5s).

## Tasks

- `T1` (S1, S2) [Slice 1]: Fix `MediaShell` broken lazy boundaries (`KaraokeSheet` barrel, `ChapterArtwork`/Zod in client `ApiMangaSource`, `QueueColumn`, `TouchControls`).
- `T2` (S1, S2) [Slice 1]: Skip `MediaShell` & shell script on `isBare` pages; defer `MediaShell` hydration; gate/lazy-load Sentry client SDK.
- `T3` (S1, S2) [Slice 1]: Lazy-load `quick-search` on open/Ctrl+K, switch vanilla scripts to `zustand/vanilla`, remove duplicate `watchCardTitles` in `anime-card.astro`, consolidate tiny Rolldown chunks.
- `T4` (S2, S3) [Slice 2]: Convert `ScrollTop` to 100% CSS (`scroll-timeline` + `<a href="#app-top">` + `<Icon>` sprite).
- `T5` (S2, S3) [Slice 2]: Convert Baseline-safe Zero-JS components (`HomeDossier`, `AnimeCast`, `VoiceActors`, `AddToMenu`, `AccountMenu`, `MangaSectionNav`, `Modal` scroll-lock, `AnimeMediaGallery` chips).
- `T6` (S2, S3) [Slice 2]: Replace `PreviewButton` (`client:visible`) and `TryIt` (`client:visible`) React islands with pure Astro + delegated vanilla scripts.
- `T7` (S1, S3) [Slice 3]: Client & edge cache fixes (`/partials/anime` + `/search` edge cache, BFCache `private, no-cache`, catalog HTML `max-age=60`, 3 public APIs `withPublicCache`, in-memory SWR for `continue-shelf` / `watch-progress` / anonymous `search-history` guard).
- `T8` (S1, S3) [Slice 3]: Enable `/media` AVIF content negotiation (`Accept` + `Vary: Accept`), parallel disk-cache hit I/O + fire-and-forget `touch()`, drop buffer copy, in-memory rate limit for `/media` hits.
- `T9` (S1, S3) [Slice 4]: Fix `<EntityHero>` LCP (`slot="head"` preload + `loading="eager"`), pass `sizes`/`mediaWidthsUpTo`/`width`/`height` on `SearchResults`/`DockFrame`/`ItemContext`/`ParentEntityCard`/`AboutHero`/`HomeSearchCta`, remove double `<img>` LQIP in `Picture`.
- `T10` (S1, S3) [Slice 4]: Carousel slides 2-6 `loading="lazy"` + `w=1440` bucket; `/preferences` & `/onboarding/profile` lazy-load 336 `ImagePicker` options; `PlayerDock` cap SSR `QueueColumnView` to 10 rows + remove outdated `no-store` on stored manga chapters.
- `T11` (S1, S3) [Slice 4]: `/search/music` & `/search/anime` & `/artist` remove dual grid+list DOM + lightweight SVG waveform + migrate top repeated inline Tabler SVGs to `<IconSprite>`; `/about` `limit: 16 -> 3`; `/docs` compact JSON.
- `T12` (S1, S3) [Slice 5]: Split route-specific CSS out of `src/styles/global.css` + reduce `.button-*` `@apply` duplication.
- `T13` (S1, S3) [Slice 5]: Fix SSR waterfalls & over-fetching (`home-sections`, `search`, `anime`, `manga`, `character`, `staff`, `artist`).
- `T14` (S4) [Slice 6]: Full verification gate + 18-page Lighthouse mobile re-benchmark + before/after ledger.

## Log

- `L1`: User requests:
  - "quiero reducir las megas de tranferencias que hy en la pagina y a su ves mejorar la velocidad de carga y respuesta de la misma entonce quiero que anlaisis toda la carga de la pagina la velocidad y el codigo hagas el benchmark de lirehose completo e investigues todas las formas de optimizacion posible este stack que planes todos los puntos y me los presentes con el porcentage estimado de mejora por cada cambio y el global"
  - "bueno ahora quiero que actualices contra main y hagas este mismo analicis en todas las paginas de la app para optimizarlas todas al maximo y sen lo mas livianas posibles, tambien guiate de los criterio de optimizacion ya exixstentes en el repo @[.opencode/skills/anidev-performance]"
  - "evalua tambien cache de cliente"
  - "tambien el boton scroll to top hazlo unicamente con css"
  - "tambien verifica que componenets se puede eliminar el js y dejar solo propiedade html y css"
  - "empieza a implementar todo empieza con el js y luego la optimizacion de todas las paginas"
- `L2`: Baseline measured on `master` (`384172c0`, v0.65.0) across all 18 pages (Lighthouse 13.9.1 mobile): avg Perf 76.4 (worst: `/manga/chapter` 58, `/anime/episode` 63, `/` 65, `/search/music` 65, `/preferences` 67), avg raw transfer 1.72 MB, 0/18 passing LCP <= 2.5s.
- `L3` (2026-12-18): Slices 1-3 committed (`2ee4bdc3`, `307513fd`, `5b5287db`). Slice 4 writers from the previous session (T9/T10 hit HTTP 429, T11 unknown) left no changes in the tree; Slice 4 restarted in Claude Code ("continua bb"). Route: T9 + T10 delegated in parallel (disjoint surfaces, max 2 writers per RAM limit), T11 after.
- `L4` (2026-12-18): T9 done (writer, uncommitted): EntityHero eager + fetchpriority high (body preload dropped: a component cannot fill the layout head slot); Picture second LQIP `<img>` removed (plate-only placeholder, no blur-up); sizes/widths/dimensions on DockFrame (aspect 16/9), ItemContext, ParentEntityCard, AboutHero, HomeSearchCta. Checks: 30 focused tests pass, check:types clean. CLS not measured yet (T14). SearchResults sizes moved to T11. T11 launched.
- `L5` (2026-12-18): T11 done (writer, uncommitted): SongWaveform -> one SVG path per lane; sprite `<Icon>` in queue-add-button, filter-option, search-list-row, TextField/SubmitButton (sprite with inline fallback), song-stores; sizes on SearchResults covers + list rows; /about manga+music `limit: 3`; blur leftovers removed. Decision (orchestrator): keep dual grid+list DOM in SearchResults (viewport-chosen default + edge-cached HTML; single view needs JS and breaks no-JS mobile; hidden images are lazy). Checks: 1074 focused tests pass, check:types clean. Risk: item 3 (shared TextField/SubmitButton + global sprite list).
- `L6` (2026-12-18): T10 done: carousel slides 1-5 lazy/low priority (current+next promoted to eager by script), 1440 bucket in OPTIMIZE_WIDTH_BUCKETS + MEDIA_SRCSET_WIDTHS; profile gallery lazy via public `GET /api/profile-gallery` (`withPublicCache('LONG')`, added to `publicRoutes`); PlayerDock SSR queue capped at 10; manga chapter forced `no-store` removed (HTML embeds no signed URLs). Stale `content-pages.test.ts` expectation (browser 0, broken since T7) aligned to `CATALOG_HTML_CACHE_PROFILE`. Gate: format, format:astro, check (0 errors), check:types, build pass; test suite pass after the test fix (6 failures were that stale expectation). Browser/Lighthouse checks pending (T14).
- `L7` (2026-12-18): User: "aprovecha y corrige los warning e inofd". Biome 74 warnings + 5 infos -> 0 (real types for noExplicitAny, guards for non-null, justified biome-ignore for required `!important` and `document.cookie`). Focused tests + check:types pass.
- `L8` (2026-12-18): T12 done (writer, uncommitted): base-layout CSS 262,092 -> 252,182 B raw (39,150 -> 38,232 gzip). Moved theme-range/song-wave/preview/setting-range to owner components; lyrics.css stays global (lazy MediaShell client chunk gets no CSS); `@source not` for non-app dirs; `.button-*` shared `:is()` base. ~206 KB of the sheet is real utility usage, so the remaining lever is critical-CSS inlining, not splitting. Browser visual check pending (T14).
- `L9` (2026-12-18): T13 done (writer, uncommitted): search vocabularies parallel with loadCatalog, user search-history write fire-and-forget (counter stays awaited: feeds noindex), `listPopularGenres` cached (`CACHE_VERSIONS.searchPopularGenres: 1`); manga-page publication+media parallel with relations; character/staff description links parallel; character appearances page 1 single fetch; artist voices `limit:1` on non-voices tabs; anime-full `isDegraded` parallel with cache read. Skipped with evidence: home (already parallel, getFeatures needs carousel ids), episode loader (already allSettled), anime tab-scoped loading (tab bar needs all section counts), animeDetails/animeFull dedupe (needs redesign). 2316 tests pass, check:types clean. T14 gate + 18-page Lighthouse launched.
- `L10` (2026-12-18): T14 gate pass (format, format:astro, check, check:types, test 9497 pass, build). Lighthouse mobile 18 pages: avg Perf 77.1 -> 82.4, LCP 4.45 -> 3.81 s, TBT 63 -> 10 ms, transfer 1715 -> 1492 KB, requests 124 -> 101. Big wins: /preferences 67->92, /manga/chapter 58->83, /login 76->87, /search/music 65->73. Still 0/18 LCP <= 2.5 s (FCP floor ~2.5 s = render-blocking 252 KB CSS + shared JS). Open: /anime/episode CLS 0.216 unchanged and transfer 2696 -> 3418 KB (regression, investigate).
