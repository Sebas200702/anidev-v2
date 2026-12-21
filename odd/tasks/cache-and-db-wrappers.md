Objective: collapse per-domain cache boilerplate into one `defineCache` factory and repository try/catch boilerplate into one `wrapDb` helper, with no behavior change.
Branch: feat/cache-and-db-wrappers (worktree /home/sebas2007/Projects/anidev-v2-big-refactors, base origin/master de1bda02). Delivery: single PR per block (user choice for block 1, assumed same). Test runner: vitest (`bun run test`), `bun run check:types`, `bun run check`.

## Specs

- S1 `defineCache`: add a factory in `src/lib/cache` built on the existing `cacheGet` / `cacheSet` / `withCache` / `withStaleCache` primitives, taking prefix, version, TTL and optional stale settings, returning the key builder plus read-through helpers. Per-domain cache files that follow the `{ key(), get(), set() }` pattern (for example `src/domains/anime/cache/anime-related/cache.ts`) become one-line definitions, and services drop the hand-wired `withStaleCache({ getCache, setCache, staleKey })` plumbing. Cache keys, versions, TTLs and stale keys must stay byte-identical (no cold cache, no shape drift). Files that do not follow the pattern (disk caches, playback stores, single-flight) are left alone.
- S2 `wrapDb`: add `wrapDb(tag, ctx, fn)` next to `dbError` in `src/shared/errors/db-errors.ts` that runs `fn` and rethrows `dbError(tag, ctx, error)` on failure. Repository methods whose catch block only does `throw dbError(...)` use it; catch blocks that branch (for example foreign-key handling in user-list) stay as they are. Thrown error type, code, tag and context must stay identical.
- S3 No behavior change: existing tests stay green without changing their expectations, except tests that asserted internal wiring that no longer exists.

User request (L1) is the authority for scope.

## Tasks

| ID  | Specs  | Route                                      | Status | Commit             |
| --- | ------ | ------------------------------------------ | ------ | ------------------ |
| T1  | S1, S3 | delegated writer (core + anime), parallel  | done   | 81490410           |
| T2  | S2, S3 | delegated writer (core + people), parallel | done   | 3c29357c           |
| T3  | S1-S3  | 5 delegated writers per domain group       | done   | per-domain commits |
| T4  | S1, S3 | delegated integration writer               | done   | see L13            |

Route evidence: user global rules send every source write to a light writer; T1 and T2 have disjoint surfaces (cache vs repositories); T3 fans out per domain once both helpers exist.
Risk lines: T1/T3 cache: item 6 is mitigated by key snapshot tests; key drift would cause cold caches or stale shapes, so treat as medium. T2/T3 wrapDb: none expected.

## Log

- L1 (2026-12-18, user): "AHORA VAMOS CON LOS CAMBIOS GRANDES" then chose "Todos, en ese orden" — order: defineCache + wrapDb, then anonymous plugin + persist, then CSP with security.csp. One branch and PR per block.
- L2 Audit evidence: 67 per-domain cache files (~3.7k lines); 219 `throw dbError(` in 102 files. Domain counts (cache files / files with dbError): anime 16/20, manga 10/12, media 8/6, music 8/18, party 4/4, people 2/12, producer 1/6, search 0/8, seo 2/2, streaming 20/1, user 3/20.
- L4 T2 done: `wrapDb<T>(operation, details, fn)` in db-errors.ts (eager ctx; no special rethrow needed). People: 26 methods in 12 repositories converted, 0 kept. 3 new tests (RED via stubbed body, then GREEN). Net -12 lines only: the gain is one error path per method, not line count. Codemod reusable for fan-out: /tmp/claude-1000/s/284166357139/scratchpad/mig.py.
- L5 T1 done: `defineCache` (prefix/version/ttl/staleTtl or custom key builder → key, staleKey, get, set, wrap, wrapStale). 13 anime caches migrated; anime + lib/cache: +507 / -1212. Tests mock `@lib/cache/cache-primitives`. Side effect: search-cache-versions.test.ts broke (mocked the barrel); fix assigned to the search writer.
- L6 T3 fan-out groups: manga; music; user+party (skipping the 3 repositories PR #291 touches); streaming+media (conservative, most caches there are not the pattern); search+seo+producer+people-cache (+ search test fix).
- L7 streaming+media: no cache fits the pattern (NX locks, counters, disk LRU, memory+redis stores), all skipped; wrapDb 12 methods / 7 files, 0 kept.
- L8 manga: list + detail/full/related caches migrated (keys pinned), `withMangaDetailCache` and `keys.ts` removed; wrapDb 26 methods, 0 kept; 31 files +262/-367. Seam TODO: src/lib/cache/**tests**/cache-keys.test.ts still imports `mangaDetailCacheKeys` (fix: assert `mangaDetailCache.key(1)` etc.).
- L9 user+party: 3 user caches migrated (gallery, appearance, profile; `invalidate` kept), party caches skipped (live room state, SET NX locks). wrapDb 54 catch blocks, 0 kept; 3 PR-#291 files untouched. 31 files +341/-564. Gap: `getUserProfile` keeps `withCache` because it passes `schema: userProfileSchema` and `CacheDefinition.wrap` has no schema option — integration task may add optional `schema` to defineCache.
- L10 music: 7 caches on defineCache (incl. new musicListItemsCache, artistSearchCache, artistDetail/artistAnime replacing `withArtistDetailCache`), failure markers skipped; wrapDb 40 blocks / 18 files, 0 kept; 35 files +423/-721. Keys pinned in music-caches and artist-detail-cache tests.
- L11 search/seo/producer/people: search-cache-versions test fixed; people, producer (withProducerCache removed), search-producers, catalog-stats, search-facets, seo sitemap, description-links on defineCache with key pins. Skipped for missing `shouldCache` support: catalog-search-all, search-preview, search-trending, home-trending. wrapDb 34 methods / 16 files. 48 files +491/-455.
- L12 Integration task T4 (seam): fix `src/lib/cache/__tests__/cache-keys.test.ts` manga import; add optional `schema` and `shouldCache` to defineCache wrap/wrapStale; migrate getUserProfile and the 4 skipped search caches; full suite once.
- L13 T4 done: `CacheDefinition.with({ schema, shouldCache })` returns `{ wrap, wrapStale }` forwarding to withCache/withStaleCache. Migrated getUserProfile + catalog-search-all, search-preview, search-trending, home-trending (keys pinned). Seam: `bun run test` 9105 passed / 0 failed; check:types clean; biome errors only in this document. No RED evidence for the 6 new define-cache option tests (written after the code).
- L14 Verifier: no blockers. 48 cache definitions compared mechanically: every key, stale key and TTL matches baseline; versions/prefixes/ttl files unchanged. All 192 wrapDb conversions checked: body verbatim, tag/ctx identical, nothing moved across the try, every call returned. Gap: ~40 anime repository catch blocks never converted (fan-out missed anime repositories). Concerns accepted: eager ctx (no mutated-ctx case found), no RED for define-cache option tests.
- L15 Correction batch T5: convert anime repositories to wrapDb + frozen key table regression test over every defineCache export.
- L16 T5 done: anime repositories 33 catch blocks → wrapDb (0 kept); `cache-definitions-table.test.ts` freezes 48 definitions (key, staleKey, fresh/stale TTL). Suite 9156 passed / 0 failed. Branch rebased cleanly onto origin/master ea7cb1d5 (PR #291 merged).
- L17 T6: convert the three user repositories left out for PR #291 (user-list, watch-progress, manga-progress), then final seam run.
- L18 Coordination (Antigravity, PR #292 fix/anime-detail-title-language): overlaps 6 repositories (character-appearances, person-credits, person-decade-anime, person-position-credits, person-voices, continue: adds title_english/title_japanese) and bumps 10 entries in CACHE_VERSIONS. Plan: if #292 merges first, rebase this branch, keep their SQL columns inside the wrapDb bodies, take their CACHE_VERSIONS and regenerate the expected rows of `cache-definitions-table.test.ts` for the bumped versions only (the bump is intended, not drift).
- L19 T6 done: user repositories 7 converted, 4 kept (foreign-key branches in manga-progress upsert, user-list advance/upsert, watch-progress upsert). Seam: 9139 passed / 0 failed, check:types clean, biome errors only in this document (warnings are pre-existing).
- L20 Merge of origin/master (#292 title language, #294 anonymous users, #295 CSP) resolved per L18: 2 test conflicts (home-trending-service, cache-keys) kept our defineCache structure plus master assertions (home-trending v4, manga related v3); the 6 repositories auto-merged with master SQL columns inside wrapDb bodies and no old try/catch; master CACHE_VERSIONS kept; bumped rows updated in cache-definitions-table, cache-keys, manga-detail-keys, manga-list-cache and manga-list-items-service tests. Seam: 9432 passed / 0 failed, check:types clean.
- L3 Decision: base on origin/master (de1bda02), not on PR #291. Writers avoid lines PR #291 touched where possible; any conflict is resolved at rebase.
