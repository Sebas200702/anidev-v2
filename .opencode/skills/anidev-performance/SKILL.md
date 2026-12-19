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

### Measurement, SQL & Server Cache

- Measure before and after; no measurement, no merge. A change that does not beat noise is reverted (neutral = revert).
- Every new query gets `EXPLAIN (ANALYZE, BUFFERS)` on the local prod snapshot with prod settings. Indexes ship only if the plan changes.
- Never filter adult content with genre subqueries: use `anime.is_adult`, `manga.is_adult`, `music.is_safe` (trigger-maintained). In raw SQL write `NOT a.is_adult`.
- Never `SELECT DISTINCT` wide rows for a join filter; use `EXISTS` / `IN (subquery)` on ids.
- No unused work: lists that render N items never compute totals; fetch only the columns and media types the mapper reads.
- Independent queries run in `Promise.all`; one load per request for data shared by sections.
- Every cache states key + staleness: `withStaleCache`/`withCache`, `CacheTtl`, key without user input. Franchise/catalog data: `CacheTtl.Long`.
- Changing the shape or content of a cached value (mapper output, hrefs, new fields) bumps its entry in `CACHE_VERSIONS` (`src/lib/cache/versions.ts`; key builders interpolate it, never a `:vN` literal); otherwise production serves the old value until the TTL expires. `src/lib/cache/__tests__/cache-versions.test.ts` fails on a shape change without a bump (bump and update `cache-fingerprints.ts`), but content-only changes (same shape, e.g. href format) need a manual bump. Never invalidate or flush keys in a deploy; `scripts/cache/purge-prefix.ts` is for emergencies.
- Migrations: local only; ship a prod SQL file (`CREATE INDEX CONCURRENTLY IF NOT EXISTS`, then `ANALYZE <table>`).

### Zero-JS, Islands & Client Bundles

- **Zero-JS by default**: tabs, language filters, chip filters, dropdowns/menus, modal scroll-lock, and scroll-to-top use native HTML + CSS (`<input type="radio">` + `:has()`, `popover="auto"`/`popovertarget`, `html:has(dialog[open])`, `scroll-timeline`, `:target`).
- **No trivial React islands**: never use `client:*` React islands for simple interactive buttons/forms (`PreviewButton`, `TryIt` → delegated vanilla scripts). Never mount `MediaShell` or non-auth shell scripts on `isBare` layouts; keep `MediaShell` on `client:idle`.
- **Lazy boundaries**: never statically import heavy player/reader/karaoke surfaces or barrel re-exports into `MediaShell` or layout scripts (check build output for `INEFFECTIVE_DYNAMIC_IMPORT`).
- **Lean client deps**: never import `zod` schemas in client-side modules (use lightweight runtime guards). Vanilla Astro scripts must import `zustand/vanilla`, never React-coupled `zustand`. Gate optional third-party client SDKs (e.g. Sentry) at build time when DSN is unset.

### HTML, DOM, Images & CSS

- **HTML & DOM budgets**: never SSR-render duplicate responsive views (grid + list simultaneously), hidden picker galleries (lazy-fetch on open), 100-row prerendered queues (cap to ~10 visible rows), or 100+ decorative `<i>` elements (use SVG/CSS). Use `<Icon>` sprite instead of direct `@tabler/icons-react` imports in repeated `.astro` markup.
- **Images & LCP**: every `<Picture>` caller MUST pass `sizes`, `mediaWidthsUpTo(rendered px × 2)`, and explicit `width`/`height` (omitting `sizes` drops `srcset`). LCP hero images (`EntityHero`, carousel slide 0) MUST use `loading="eager"` + `fetchpriority="high"` and `<link rel="preload" as="image">` inside `<head>` (never `<body>`); all other slides/below-fold images MUST be `loading="lazy"`. Avoid double `<img>` LQIP HTTP requests (use CSS `--plate`). Serve AVIF via `Accept` negotiation (`Vary: Accept`) in `/media`.
- **CSS**: keep `global.css` strictly to shared tokens/shell; load route-specific CSS (`lyrics`, `settings`, etc.) only on their routes. Avoid large `@apply` expansions across repeated variants.

### Client & Edge Caching

- **Public HTML**: public pages (including `/partials/*` and anonymous `/search/*`) stay edge-cacheable (`applyHtmlCache`, no cookies or per-user markup); catalog HTML uses short browser `max-age` (30–60 s) so ClientRouter hover prefetch hits browser cache.
- **BFCache-safe auth HTML**: never stamp `private, no-store` on non-sensitive authenticated pages (`/search/*`, manga detail) — use `private, no-cache` to preserve browser BFCache.
- **Static & API caching**: set `Cache-Control` on `/public/*` assets and all public/deterministic `/api/*` endpoints (`skip-times`, `music/sources`, aligned `music/lyrics`).
- **Client fetches**: dedupe/SWR per-user client hydrations (`continue`, `watch-progress`) and guard auth-only fetches (`search-history`) for anonymous visitors (0 expected 401s).

## Decision Gates

| Signal                                                             | Action                                                                                                  |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Seq Scan on a large table, Sort above scan                         | Index for the query shape, re-run plan                                                                  |
| Function on column (`lower(x)`)                                    | Expression index + `ANALYZE`                                                                            |
| Per-row correlated subquery (SubPlan loops)                        | Stored column maintained by trigger, or rewrite                                                         |
| Planner misestimate >10×                                           | `ANALYZE` first, then rethink                                                                           |
| Expensive, read ≫ write                                            | Cache with explicit TTL                                                                                 |
| Already < 2 ms                                                     | Leave it                                                                                                |
| `INEFFECTIVE_DYNAMIC_IMPORT`, or `zod` / React `zustand` in client | Import leaf store/hook or `zustand/vanilla`; replace `zod` with lightweight runtime guard               |
| Initial HTML > 200 KB or DOM > 1,500 nodes                         | Drop duplicate responsive SSR views, lazy-fetch pickers, cap queues (~10 rows), `<Icon>` sprite         |
| `<Picture>` missing `sizes`, or LCP preload in `<body>`            | Pass `sizes` + `mediaWidthsUpTo`; move preload to `<head>` + `loading="eager"` + `fetchpriority="high"` |
| `private, no-store` on non-sensitive authenticated route           | Switch to `private, no-cache` to preserve browser BFCache                                               |
| Repeat per-user client fetches or anonymous 401s                   | Dedupe/SWR hydrations; guard auth-only fetches (`search-history`) with session hint                     |

## Benchmarking (Lighthouse behind Brotli)

`@astrojs/node` serves no compression, so raw-local Lighthouse numbers overstate
HTML/CSS/JS download time on simulated slow 4G: **raw-local FCP/LCP are
invalid**. Production (Cloudflare) serves Brotli. Measure through the proxy:

```bash
PORT=4332 HOST=127.0.0.1 bun run dist/server/entry.mjs &   # built server
bun run perf:bench --origin http://127.0.0.1:4332 --out /tmp/bench/after --label after
bun run perf:bench --base https://anidev.app --out /tmp/bench/prod        # no proxy
bun run perf:bench --out /tmp/bench/after --compare /tmp/bench/before     # before > after
```

Flags: `--budget-kb` (default 1024: per-page PASS/FAIL on compressed transfer, over-budget pages list their top 5 requests), `--runs N` (median by Perf), `--pages /a,/b`, `--port` (proxy, 4340).
Output: per-page JSON, `ledger.md`, `metrics.json`. Code: `scripts/perf/`.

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
