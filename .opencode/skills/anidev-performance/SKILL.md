---

name: anidev-performance
description: "Trigger: new feature, repository, query, service, page, cache, index, migration, perf review. Enforce AniDev's measured performance budget on every change."
license: Apache-2.0
metadata:
author: "Sebas200702"
version: "1.0"
---

## Activation Contract

Load before planning or reviewing ANY feature that adds or changes a DB query, repository, service, page route, cache, image, client island or migration in this repo. Load together with `performance-optimization` (method) and `frontend` (UI).

## Hard Rules

- Measure before and after; no measurement, no merge. A change that does not beat noise is reverted (neutral = revert).
- Every new query gets `EXPLAIN (ANALYZE, BUFFERS)` on the local prod snapshot with prod settings. Indexes ship only if the plan changes.
- Never filter adult content with genre subqueries: use `anime.is_adult`, `manga.is_adult`, `music.is_safe` (trigger-maintained). In raw SQL write `NOT a.is_adult`.
- Never `SELECT DISTINCT` wide rows for a join filter; use `EXISTS` / `IN (subquery)` on ids.
- No unused work: lists that render N items never compute totals; fetch only the columns and media types the mapper reads.
- Independent queries run in `Promise.all`; one load per request for data shared by sections.
- Every cache states key + staleness: `withStaleCache`/`withCache`, `CacheTtl`, key without user input. Franchise/catalog data: `CacheTtl.Long`.
- Changing the shape or content of a cached value (mapper output, hrefs, new fields) bumps its entry in `CACHE_VERSIONS` (`src/lib/cache/versions.ts`; key builders interpolate it, never a `:vN` literal); otherwise production serves the old value until the TTL expires. `src/lib/cache/__tests__/cache-versions.test.ts` fails on a shape change without a bump (bump and update `cache-fingerprints.ts`), but content-only changes (same shape, e.g. href format) need a manual bump. Never invalidate or flush keys in a deploy; `scripts/cache/purge-prefix.ts` is for emergencies.
- Public pages stay edge-cacheable: no cookies or per-user markup on anonymous HTML (`applyHtmlCache`).
- Images: shared `Picture`, `mediaWidthsUpTo(rendered px × 2)`, explicit size, `loading="lazy"` below the fold.
- Zero-JS by default; islands only when interaction requires it.
- Migrations: local only; ship a prod SQL file (`CREATE INDEX CONCURRENTLY IF NOT EXISTS`, then `ANALYZE <table>`).

## Decision Gates

| Signal                                      | Action                                          |
| ------------------------------------------- | ----------------------------------------------- |
| Seq Scan on a large table, Sort above scan  | Index for the query shape, re-run plan          |
| Function on column (`lower(x)`)             | Expression index + `ANALYZE`                    |
| Per-row correlated subquery (SubPlan loops) | Stored column maintained by trigger, or rewrite |
| Planner misestimate >10×                    | `ANALYZE` first, then rethink                   |
| Expensive, read ≫ write                     | Cache with explicit TTL                         |
| Already < 2 ms                              | Leave it                                        |

## Execution Steps

1. Read `references/checklist.md`.
2. Record the budget in the feature doc `## Specs` (db ms cold, queries per render).
3. Baseline: `Server-Timing` on prod + EXPLAIN on the snapshot.
4. Implement test-first; add legacy-vs-new equivalence specs when SQL changes.
5. Re-measure the same way; keep or revert.
6. Log the ledger (idea | before → after | verdict) in the PR description.

## Output Contract

Return the ledger, the EXPLAIN evidence per query, the cache keys/TTLs added, and any prod SQL file the maintainer must run.

## References

- `references/checklist.md` — measurement commands, snapshot setup, review checklist.
- `AGENTS.md` — "Server-Timing", "Stored safety/popularity columns", "Anonymous HTML edge cache", "Public edge cache".
- `odd/tasks/db-query-optimization.md` — worked example with ledgers.
