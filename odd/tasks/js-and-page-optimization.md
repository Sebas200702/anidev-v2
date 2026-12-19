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
