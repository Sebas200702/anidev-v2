Objective: remove hand-rolled code that duplicates tools already in the stack (audit block 1, nine quick wins).
Branch: feat/quick-wins-simplification (worktree /home/sebas2007/Projects/anidev-v2-quick-wins, base master c67db39c). Delivery: ask-on-risk. Test runner: vitest (`bun run test`), types `bun run check:types`, lint `bun run check`, e2e playwright.

## Specs

- S1 Trailing slash: replace the hand-rolled `src/middleware/trailing-slash/*` middleware with Astro's `trailingSlash: 'never'` config. Redirect behavior for page URLs with a trailing slash must stay a permanent redirect to the slashless URL. Exclusions that matter today (`/api/`, `/media/`, `/og/`, `/_astro/`, `/sitemaps/`, files with extensions) must not start breaking. Verify Astro behavior with Context7 before deleting.
- S2 Session cookie check: replace `src/middleware/session-cookies/service.ts` cookie-name matching (`hasAuthCookie`, `authCookieNames`) with Better Auth's `getSessionCookie()` from `better-auth/cookies`, keeping the same optimistic semantics.
- S3 Dead session state: remove `locals.session` (written, never read) and the unused `sessionResponseSchema`.
- S4 Dead Drizzle relations: delete the 7 unused `relations()` declarations (`auth-relations.ts`, `party-relations.ts`, `playlist-relations.ts`) and their barrel exports. `db` stays `drizzle(pool)` without schema.
- S5 Dead exports: delete exports used only by tests or by nobody (audit list), with their tests. Verify each with a repo-wide grep including `.astro`, `e2e/`, `scripts/` and dynamic imports before removal.
- S6 Shared hooks: replace duplicated `use-is-phone.ts` / `use-is-touch.ts` with one shared `useMediaQuery(query)`; merge `use-idle.ts` and `use-touch-visibility.ts` into one shared idle timer hook; compute derived visibility during render instead of in `useEffect`.
- S7 Provider HTTP client: extract one shared provider POST helper used by the manga, music and streaming provider clients (URL check, Bearer secret, timeout, JSON parse, never-throw result).
- S8 `updatedAt`: use Drizzle `$onUpdate(() => new Date())` on the affected columns and remove manual stamping, except where verification shows the `onConflictDoUpdate` path needs it, and except the intentional `excluded.updated_at` copy in list-import.
- S9 CLI version: align the pinned `@better-auth/cli` version in `package.json` scripts with the installed `better-auth` 1.7.14.

User request (L1) is the authority for scope; no behavior change beyond these specs.

## Tasks

| ID  | Specs               | Route                            | Status         | Commit         |
| --- | ------------------- | -------------------------------- | -------------- | -------------- |
| T0  | setup               | delegated (setup worker)         | done           | baseline green |
| T1  | S1                  | delegated writer A (parallel)    | done, verified | 709f68a1       |
| T2  | S2, S9 (S3 dropped) | delegated writer B (parallel)    | done, verified | d8412a6d       |
| T3  | S4, S8              | delegated writer C (parallel)    | done, verified | 060f1ed2       |
| T4  | S6                  | delegated writer D (parallel)    | done           | 1321d199       |
| T5  | S7                  | delegated writer E (parallel)    | done           | 4d85eee6       |
| T6  | S5                  | delegated writer F (after T1-T5) | done           | see Log L12    |

Route evidence: user global rules route every source write to a light writer subagent; T1-T5 have disjoint edit surfaces and run in parallel; T6 touches files across domains, so it runs last.
Risk lines: T1 item 3 (public URL redirect behavior); T2 item 2 (auth guard) + item 5 (tooling version); T3 item 1 (persisted timestamps behavior); T4-T6 none expected.

## Log

- L1 (2026-12-18, user): "arraca el bloque de los nueve" — referring to the proposed quick-wins block: 1 trailingSlash config, 2 getSessionCookie, 3 dead locals.session + sessionResponseSchema, 4 dead relations, 5 dead exports, 6 duplicated hooks, 7 provider client, 8 $onUpdate, 9 CLI version.
- L3 Baseline on master c67db39c: vitest 9038 passed / 0 failed; check:types clean; biome only flags this document. No `.env` in the worktree (copy denied).
- L4 T1 done by writer A: `trailingSlash: 'never'`, middleware deleted. Built server: `/anime/` 301 → `/anime`, POST `/api/health/` 308. Diffs accepted: no Cache-Control on redirect; slashed `/api/`, `/media/`, `/og/`, `/sitemap.xml/` now redirect instead of passing through.
- L5 T2 writer B: S2 done (`getSessionCookie`, only default `better-auth.` prefix now matches; server.ts sets no custom prefix). S9 done: `@better-auth/cli` is deprecated, CLI is now package `auth@1.7.14`. S3 DROPPED: audit claim refuted — `src/pages/api/auth/password.ts:30` reads `locals.session`, and `sessionResponseSchema` pins the route contract in `auth-routes.test.ts`. Both stay.
- L6 T3 writer C: S4 done (3 relations files deleted, no consumers). S8 partial by design: `$onUpdate` on user_anime_list, watch_progress, manga_progress (drizzle 0.45.4 `buildUpdateSet` fires on update().set() and onConflictDoUpdate — source `pg-core/dialect.js:100-113`); manual stamps removed there. Kept: playlist (likes.ts updates likeCount without bumping updatedAt, owner list orders by it), music_lyric_cut demand stamp, user_queue (stamp returned), list-import excluded copy. Open for verifier: any write on the 3 converted tables that previously did NOT bump updatedAt now does.
- L7 T5 writer E: S7 done. `postProvider` in src/shared/http/provider-post.ts (ok / not-found / disabled / failed+reason). Music strips reason, manga maps non-ok to undefined, streaming keeps dedupe + logs. Domain tests unchanged and green; 8 new helper tests (RED: helper absent, GREEN after). Net -59 lines in tracked files.
- L8 T4 writer D: S6 done. `useMediaQuery` + `useIdleTimer` in src/shared/hooks; old hooks kept as one-line wrappers. Deviation accepted: touch visibility uses adjust-state-during-render instead of `!canHide || isVisible`, because the literal formula would block tap-to-hide while paused (characterization test pins it).
- L9 Committed T1-T5 as 5 work-unit commits; independent verifier launched for S1, S2, S8 (risk items 3, 2, 1) plus full-suite seam check.
- L10 Verifier: no blockers. Suite 9053 passed / 0 failed; types clean; biome only this doc. S1 probes on built server: slashed pages 301, HEAD/non-GET and slashed /api|/media|/og 308 to slashless; slashless serve 200. S2: production cookie `__Secure-better-auth.session_token` matches (node_modules/better-auth/dist/cookies/index.mjs:263-272). S7 differential: no difference. S8: all writes to the 3 tables already stamped updatedAt, no new stamping; list-import explicit value wins. S9: auth@1.7.14 depends on better-auth 1.7.14.
- L11 Decision: accept S1 differences (no Cache-Control on redirect; slashed API URLs redirect 308, fetch follows 308 keeping method/body). Rejected alternative `trailingSlash: 'ignore'` + API guard: it re-adds the code we removed.
- L12 T6 writer F: S5 done. 20 of 21 candidates removed (all were test-only or unused); `clearUnavailablePreviews` kept as test setup hook. Whole dead files removed: manga-detail-view/util.ts, player engines/episode/source-order/. Suite 9021 passed / 0 failed (32 tests of dead code removed); types clean. 28 files, +72 / -719. Parent spot check: grep finds no remaining reference to removed names.
- L2 Decision: S4 deletes dead relations instead of passing `{ schema }` (goal is less code; no consumer of `db.query`).
