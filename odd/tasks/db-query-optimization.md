# DB query optimization

Objective: remove the slow PostgreSQL queries measured in production (pg_stat_statements, 2026-12-14), all of them, not only the worst.
Branch: `perf/db-queries` · Delivery: `ask-on-risk` · Test runner: Vitest (`bun run test`), integration `bun run test:integration` against a local Postgres restored from the 2026-12-14 prod dump.

## Specs

- **S1** — "la idea es optimizar todas no solo las peores": every app query with mean > 10 ms in the inventory below gets a fix or a documented reason it stays.
- **S2** — Home shelves must not compute list totals they discard (`count(distinct ...)` for anime, manga, music shelves). Pages that show totals keep them.
- **S3** — Source-manga lookup on the anime detail page (`anime-source-manga`, 154 ms × 42) must use indexes and be cached; result unchanged.
- **S4** — Missing indexes added through a Drizzle migration: `manga (lower(title))`, `manga (lower(title_english))`, popularity sort `members` on anime and manga, plus any FK/join index EXPLAIN shows missing for the detail-page queries (manga_character, manga_relation, character_voice_actor, manga_producer, anime_media). Production applies them manually with `CREATE INDEX CONCURRENTLY` (agents never touch prod DB).
- **S5** — The per-row adult-content filter (`NOT EXISTS` over genres) for anime, manga and music, and the per-row music popularity subquery, replaced by precomputed, indexed columns kept correct by the database itself; query results unchanged (same rows, same order).
- **S6** — Cold-cache theme misses reduced (shelf/facet results cached long enough); facet count query (`GROUP BY type UNION ALL status`, 94 ms) cached.
- **S7** — `ingest.task` count (176 ms × 15) belongs to the scraper repo: deliver the index SQL to the user, no change here.
- **S8** — Re-measure with the same probe (Server-Timing + pg_stat_statements) and report before vs after per query.

- **S9** — "soluciona todos los problemas": the manga detail page must not block up to 6 s (`MANGA_REFRESH_WAIT_MS`) waiting for an external chapter refresh when a manga has no stored chapters; it responds immediately (chapters empty / "searching" state) while the refresh continues in the background, and later visits show the chapters.
- **S10** — "soluciona todos los problemas": internal links to catalog entities (e.g. home `/manga/2`, `/music/5002`) point at the canonical slug URL so a click does not pay a 301 hop.

- **S11** — "cual es el loader de la pagina de manga ? quiero que hagas un buen loader": the manga detail chapter list gets a proper loading state while chapters are being searched (today a plain text line "Searching for chapters…"): skeleton rows matching the chapter row shape, accessible status, `prefers-reduced-motion` respected, and a final state when polling gives up with no chapters (today it keeps saying "Searching…" forever after `MAX_POLLS`).

- **S12** — "cambia me gustaria que music tambien tenga el slug": music pages move to a canonical slug URL `/music/:id/:slug` like anime/manga (`src/pages/anime/[malId]/index.astro` + `[slug]` pattern, `resolveEntityPage` in `src/shared/utils/entity-route/util.ts`); the bare `/music/:id` (and a wrong slug) redirects to the canonical URL so existing links and indexed URLs keep working; every internal music link, canonical tag and sitemap entry emits the slug.

- **S13** — "manga tambien usa es patron para todas las paginas de entidad": every entity page follows the `[id]/index.astro` redirect + `[id]/[slug]/[...tab].astro` pattern. Audit: anime, manga, character, staff, studio, magazine comply; music → T12; artist lacks the bare-id redirect (`/artist/1` → 404 in prod) → folded into T12.

Assumption: "results unchanged" is verified by comparing old vs new query output on the restored prod dump.

### Inventory (prod, mean ms × calls)

| Query                                                  | mean                                 | calls       | Task                                            |
| ------------------------------------------------------ | ------------------------------------ | ----------- | ----------------------------------------------- |
| source-manga join lower(title) OR lower(title_english) | 154.0                                | 42          | T2, T3                                          |
| ingest.task due count (scraper)                        | 176.3                                | 15          | T7                                              |
| anime list select (shelf/carousel)                     | 132.8 / 104.2 / 89.8 / 300.8 / 179.4 | 13/15/4/1/1 | T1, T3, T4                                      |
| manga list select                                      | 200.2 / 127.8 / 123.2                | 8/8/2       | T1, T3, T4                                      |
| manga count(distinct) adult filter                     | 184.6 / 82.1 / 114.1                 | 8/8/2       | T1, T4                                          |
| anime select distinct with genre join                  | 104.0 / 32.0 / 37.3                  | 8/11/9      | T3, T4                                          |
| anime count(distinct) genre join / adult               | 77.5 / 29.7 / 34.1 / 276.3 / 31.3    | 8/11/9/1/3  | T1, T4                                          |
| anime_media where anime_id in (...)                    | 38.2                                 | 41          | T5                                              |
| music count / select with safe filter                  | 145.2 / 137.9 / 110.5 / 91.4         | 2/2/2/2     | T1, T4                                          |
| manga_character join character                         | 26.7                                 | 11          | T5                                              |
| manga_relation joins                                   | 17.8 / 14.3                          | 11/11       | T5                                              |
| character_voice_actor join staff                       | 14.3                                 | 11          | T5                                              |
| manga_producer join producer_title                     | 13.6                                 | 11          | T5                                              |
| anime facet counts GROUP BY type/status                | 93.8                                 | 1           | T6                                              |
| manga_chapter / chapter_source inserts                 | 10–70                                | 1 each      | stays: batch writes from the background refresh |

## Tasks

| ID  | Specs    | Route                                                                 | Status                                                                                                                     | Commit             |
| --- | -------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| T0  | S1       | delegated (worker)                                                    | done — local `anidev_prod_snapshot` (31,362 anime, 87,120 manga); baseline: 160 shapes, 51 plans in scratchpad `baseline/` | —                  |
| T1  | S2       | delegated (writer A, parallel with T2)                                | done (RED 13 failing → green)                                                                                              | 14b939a5           |
| T2  | S3       | delegated (writer B, parallel with T1)                                | done (unit green; integration old-vs-new spec pending T0)                                                                  | d334a8b3           |
| T3  | S4       | delegated (after T0)                                                  | done — 8 indexes (L8), migration 0032, prod SQL `db-query-optimization-prod-indexes.sql`                                   | d7fb64b2           |
| T4  | S5       | delegated (after T3) — Risk items 1, 4                                | done; verifier FAIL → fixed in 0034 → recheck PASS (L10, L13)                                                              | d10ff62b, 978afa3f |
| T5  | S4       | delegated (after T0, EXPLAIN-driven)                                  | todo                                                                                                                       | —                  |
| T6  | S6       | delegated (writer)                                                    | done (shelf items Long TTL; facet counts cached 24 h)                                                                      | db2778e2           |
| T7  | S7       | inline (SQL handoff in L9)                                            | done                                                                                                                       | —                  |
| T9  | S9       | delegated (writer)                                                    | done (RED 4 failing → green)                                                                                               | ecb015e4           |
| T10 | S10      | delegated (writer, parallel with T4)                                  | done                                                                                                                       | 5b7eeb1e           |
| T11 | S11      | delegated (writer, after T10: shares manga components; max 2 writers) | done (visual check pending: Vercel preview `/showcase?component=manga-chapter-list`)                                       | dc193d29           |
| T12 | S12, S13 | delegated (writer, after T10: same link surface)                      | done (e2e `music-page.spec.ts` not run locally)                                                                            | cf4c5547           |
| T8  | S8       | delegated (probe worker) + user runs pg_stat_statements               | todo                                                                                                                       | —                  |

## Log

- **L1** (2026-12-14, user): "como va esas metricas ya hay un dia de uso y ciento de peticiones es mas podemos generar mas metricas nosostros mismos probando los enpoints si es necesario usemos los proxies"
- **L2** (user): "la idea es optimizar todas no solo las peores"
- **L3** Evidence: Server-Timing probe — home app 546 ms avg (db sum 734 ms, ~9 queries), manga detail app ~1 s with db 36 ms (6 s `MANGA_REFRESH_WAIT_MS` wait when a manga has no chapters: behavior change, pending user decision, not in scope), anime 109 ms, music 27 ms. Explorer mapped queries to `anime-list`, `manga-list`, `music-list` repositories via home shelves (`runRandomQuery`), and `anime-source-manga` on the anime detail page; existing indexes listed (manga lacks lower(title) and members indexes; anime lacks members).
- **L5** (user): asked to follow the `performance-optimization` skill (addyosmani/agent-skills; skills.sh flags it Snyk medium; content is text only). Applied rules: EXPLAIN ANALYZE before/after for every index (revert if the plan does not change), one change per measurement, keep/revert ledger in the PR description, every cache states key and staleness.
- **L6** Baseline on the snapshot (cold Redis, jit off): T2 new query matches the old on 65 anime (spec needs a longer timeout: legacy SQL ~8 s total). Worst shapes: music list with per-row popularity SubPlan + adult filter 139 ms; music count 96 ms; home people characters 80 ms (Seq Scan character, sort favorites); home manga/anime trending 67/44 ms (sort status-first + popularity_rank); manga list sorted by members 65 ms; anime themed shelf media-type HAVING 36 ms (estimate 100x low); source-manga new query still Seq Scans manga 73 ms (no lower(title) index on manga). No index on members/popularity_rank/favorites anywhere. Facet-count query not reached by the probed routes (find caller before T6). Detail-page joins (voice actors, relations, producers) 6–17 ms: fine.
- **L8** T3 index trials (snapshot, median of 3 warm runs, cumulative): KEEP manga lower(title)+lower(title_english) 78.9→0.31 ms (shape 13); anime members 28.4→0.40 (22; no change on DISTINCT+genre shapes 15/25/34); manga members 65.6→2.4 (5), 23.9→2.8 (24), regression 8.6→15.4 (16, accepted: net gain); character favorites 95.3→0.77 (0); anime (score, rank, mal_id) 26.2→0.42 (20); status-first expression partial indexes anime 49.1→1.01 (4), manga 63.3→0.34 (1). DROP: plain/partial popularity_rank indexes (unused). Genre subplan: no index helps (80-row table) → T4. Voice actors ⨝ staff: planner cost choice; `random_page_cost=1.1` worth testing (config, user decision). Total size ~20.5 MB.
- **L9** T7 handoff (scraper repo, not this repo): `ingest.task` due-count poller (176 ms × 15). Run in prod: `CREATE INDEX CONCURRENTLY IF NOT EXISTS ingest_task_status_refresh_after_idx ON ingest.task (status, refresh_after) WHERE refresh_after IS NOT NULL;` then `ANALYZE ingest.task;` — and add the same index as a migration in the scraper repo.
- **L10** T4 independent verifier: equivalence PASS on every row (31,362 anime, 87,120 manga, 26,777 music); writer patterns PASS; prod SQL PASS (step A 75 ms metadata-only, backfill ~9 s row locks only, reads unaffected); FAIL on concurrency (fail-open race link-vs-genre on music.is_safe; stale-true flag from concurrent genre deletes; TRUNCATE gap). Fixed in migration 0034 (`978afa3f`): FOR SHARE on link inserts, ordered FOR UPDATE in refresh functions, AFTER TRUNCATE full refresh; 6/7 new specs RED on old functions → green; 54 integration specs green.
- **L11** `random_page_cost` 1.1 + `effective_cache_size` 2GB tested on the snapshot (51 shapes: 7 faster, 1 within noise, total 875 → 773 ms); user applied it in prod (ALTER SYSTEM + reload; confirmed `source = configuration file`, value 1.1).
- **L12** Gate: format/check/types OK, `bun run test` 893 files / 6572 tests green, build OK, e2e 110 passed (incl. `music-page.spec.ts`), integration 52/53 — only `storage.integration.test.ts` fails: MinIO (`storage` profile) not running locally (environmental).
- **L13** Verifier recheck of 0034: PASS on all items — race in both orders (`is_safe = f`), concurrent manga genre deletes (`is_adult = f`), TRUNCATE ×3 (0 mismatches), prod SQL applies on a pre-T4 copy and its Rollback works (function definitions hash-identical to the migration). Deadlock smoke: opposite-order multi-statement updates deadlock with or without the triggers (inherent to that access pattern); single-statement bulk updates never deadlocked.
- **L7** (user): "soluciona todos los problemas" — scope now includes the 6 s manga refresh wait (S9) and slugless internal links (S10), previously pending.
- **L4** Decision: precomputed safety/popularity columns maintained by DB triggers (writer-agnostic: the scraper writes genres directly), not by app code.
