# AniDev performance checklist

## Budgets (defaults unless the feature doc says otherwise)

### Origin & DB

- New page cold render on the origin: <= 150 ms app, <= 50 ms db.
- <= 10 queries per render; no single query > 20 ms on the snapshot.
- Cached render: ~0 db.

### Frontend & Client

- Mobile Lighthouse Performance >= 90, LCP <= 2.5 s, CLS <= 0.1, INP <= 200 ms.
- Initial HTML <= 150–200 KB raw, DOM <= 1,500 nodes.
- Initial JS on non-player pages: 0 KB React hydrated on load; total gzip within `client-budget.json`.

## Prod measurement (Server-Timing)

Non-cached responses carry `Server-Timing: db;dur;desc="N queries", cache, app`.
Bypass Cloudflare with any fake cookie, take 3+ samples:

```bash
curl -s -o /dev/null -H 'Cookie: session_token=probe' \
  -w '%{time_total} %header{server-timing}\n' https://anidev.app/<path>
```

The header is skipped on `/api/auth`, `/api/user` and public-cached responses (see AGENTS.md).

## pg_stat_statements in prod (maintainer runs on the server)

Reset, generate traffic, then list the heaviest statements. Use a quote-safe
heredoc; never nest quotes inline.

```bash
docker exec -i $(docker ps -q -f name=anidev-database) sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
SELECT pg_stat_statements_reset();
SQL

# ... generate traffic, then:
docker exec -i $(docker ps -q -f name=anidev-database) sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
SELECT calls,
       round(total_exec_time::numeric, 1) AS total_ms,
       round(mean_exec_time::numeric, 2)  AS mean_ms,
       left(query, 120)                   AS query
FROM pg_stat_statements
WHERE mean_exec_time > 5
ORDER BY total_exec_time DESC
LIMIT 25;
SQL
```

## Local prod snapshot

- DB `anidev_prod_snapshot` in container `anidev-v2-postgres-1`.
- If missing, restore a fresh dump into a NEW database:
  `pg_restore --no-owner --no-privileges -j 2 -d anidev_prod_snapshot <dump>` then `ANALYZE;`.
- NEVER point tooling at the remote prod DB.
- Destructive trials use throwaway copies and are dropped afterwards:
  `CREATE DATABASE x TEMPLATE anidev_prod_snapshot;` ... `DROP DATABASE x;`

## EXPLAIN method

```sql
SET jit = off;
SET random_page_cost = 1.1;
SET effective_cache_size = '2GB';
EXPLAIN (ANALYZE, BUFFERS) <query with real parameters>;
```

- Capture real parameters: `ALTER DATABASE anidev_prod_snapshot SET log_min_duration_statement = 0;`,
  run the local dev server against the snapshot, read the logs, then
  `ALTER DATABASE anidev_prod_snapshot RESET log_min_duration_statement;`.
- Discard one warm-up run, take the median of 3.
- Compare plan nodes (scan type, sort, loops, buffers), not only time.

## What we learned (anti-pattern -> fix)

| Anti-pattern                                                                                                                                                                             | Fix                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Genre `NOT EXISTS` per row for adult filtering                                                                                                                                           | Stored flags (`is_adult`, `is_safe`) maintained by trigger                                           |
| Correlated `max()` per row for sorting                                                                                                                                                   | Stored column                                                                                        |
| `GROUP BY ... HAVING count(distinct ...)` over big link tables                                                                                                                           | One `EXISTS` per required value                                                                      |
| `SELECT DISTINCT` + genre join                                                                                                                                                           | Resolve ids first, then `EXISTS`                                                                     |
| `OR` across `lower()` expressions                                                                                                                                                        | `UNION ALL` of two indexed lookups + expression indexes                                              |
| Empty strings vs NULL (`title_english = ''`)                                                                                                                                             | Guard with `<> ''`                                                                                   |
| New expression index ignored by planner                                                                                                                                                  | `ANALYZE <table>` in prod                                                                            |
| Totals recomputed per page                                                                                                                                                               | Cache totals per filter set, without page/sort                                                       |
| Awaiting a slow external call in page render                                                                                                                                             | Background job + loader state with `no-store`                                                        |
| Cached mapped output (with hrefs/fields) written before a code change keeps serving the old shape for the whole TTL (home dossier kept bare /anime/:id links 24 h after the slug change) | Bump its `CACHE_VERSIONS` entry (e.g. `homeTrending`) in the same change; never flush keys on deploy |

## Frontend & Client Cache Anti-Patterns

| Anti-pattern                                                                 | Fix                                                                                                         |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Barrel import defeating `React.lazy` (`INEFFECTIVE_DYNAMIC_IMPORT`)          | Import leaf store/hook directly                                                                             |
| `zod` imported in client source                                              | Lightweight TS runtime guard                                                                                |
| `<Picture>` without `sizes`                                                  | Silently drops `srcset`; always pass `sizes` + `mediaWidthsUpTo`                                            |
| `<EntityHero>` `<link rel="preload">` in `<body>` + default `loading="lazy"` | `slot="head"` + `loading="eager"` + `fetchpriority="high"`                                                  |
| Dual grid+list SSR HTML / 336 hidden picker buttons / 100 SSR queue rows     | Single view / lazy-fetch on open / cap to ~10 visible rows                                                  |
| Direct `@tabler/icons-react` in loops                                        | `<Icon>` sprite                                                                                             |
| `private, no-store` on `/search/*` or non-sensitive pages                    | `private, no-cache` (preserves BFCache)                                                                     |
| Uncached `/public/*` (`max-age=0`) or `/partials/*`                          | Explicit `Cache-Control` headers & `CATALOG_HTML_ROOTS`                                                     |
| Anonymous fetch to auth-only `/api/search-history`                           | Guard with session hint/cache (0 expected 401s)                                                             |
| JS-driven tabs/dropdowns/scroll-top/scroll-lock                              | Native HTML+CSS (`<input type="radio">` + `:has()`, `popover`, `scroll-timeline`, `html:has(dialog[open])`) |

## Tests

- Legacy-vs-new equivalence integration specs: `*.integration.test.ts`,
  `describe.skipIf(!process.env.RUN_DB_TESTS)`, 60 s timeout.
- Specs must be self-sufficient on CI's fresh DB seeded only by `bun run db:seed:e2e`:
  create missing rows, clean only what you created.
- Trigger changes need two-session race specs.

## Prod rollout

- Indexes with `CONCURRENTLY`, outside transactions.
- Schema/trigger SQL starts with `SET lock_timeout = '3s';`.
- Order: prod SQL first, then deploy the code that reads it.
- Include a tested rollback block in the SQL file.

## Review checklist

- [ ] Before/after measured (Server-Timing and/or EXPLAIN); neutral changes reverted.
- [ ] EXPLAIN (ANALYZE, BUFFERS) on the snapshot for every new query; indexes justified by plan change.
- [ ] Adult filtering uses stored flags, no genre subqueries.
- [ ] No `SELECT DISTINCT` on wide rows; `EXISTS` / `IN (subquery)` instead.
- [ ] No unused work: no totals for fixed-size lists, only needed columns/media types.
- [ ] Independent queries in `Promise.all`; shared data loaded once per request.
- [ ] Every cache has key (no user input), TTL and staleness documented.
- [ ] Cached value shape or content changed → its `CACHE_VERSIONS` entry bumped (and its row in `cache-fingerprints.ts` updated when guarded; content-only changes are not detected by the test).
- [ ] Anonymous HTML (including `/partials/*` and `/search/*`) stays edge-cacheable (no cookies / per-user markup); catalog HTML sets short browser `max-age` (30–60 s).
- [ ] Non-sensitive authenticated pages use `private, no-cache` (never `private, no-store`) to preserve BFCache; `/public/*` and public `/api/*` endpoints set explicit `Cache-Control`.
- [ ] Per-user client hydrations (`continue`, `watch-progress`) are deduped/SWR; auth-only fetches (`search-history`) are guarded for anonymous visitors (0 expected 401s).
- [ ] Images use `<Picture>` with `sizes`, `mediaWidthsUpTo`, and explicit `width`/`height`; LCP hero uses `loading="eager"` + `fetchpriority="high"` + `<head>` preload; below-fold images are `loading="lazy"`; no double `<img>` LQIP.
- [ ] Zero-JS by default (tabs, filters, dropdowns, scroll-lock, scroll-to-top use native HTML+CSS); no trivial React `client:*` islands; `MediaShell` stays `client:idle` and absent on `isBare` layouts.
- [ ] Clean client bundles: no `INEFFECTIVE_DYNAMIC_IMPORT`, no `zod` in client code, `zustand/vanilla` in Astro scripts, optional SDKs (Sentry) build-gated when DSN unset, total gzip within `client-budget.json`.
- [ ] HTML/DOM/CSS budgets respected: <= 150–200 KB HTML, <= 1,500 DOM nodes, no duplicate SSR responsive views or hidden picker galleries, `<Icon>` sprite in loops, route-specific CSS kept out of `global.css`.
- [ ] Prod SQL file: `CONCURRENTLY`, `ANALYZE`, `lock_timeout`, rollback, ordering noted.
- [ ] Equivalence integration specs pass on a fresh seeded DB.
