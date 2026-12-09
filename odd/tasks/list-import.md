# List import — MyAnimeList and AniList

Objective: import a user's public anime list from MyAnimeList or AniList (by public username) into `user_anime_list`, idempotently, newest entry wins. Roadmap Fase 2, change 3/3.
Branch: `feat/list-import` (from `master` `1a3bd31`, v0.27.0) · Delivery: `ask-on-risk` · Runner: Vitest (`bun run test`), gate `format → check → check:types → test → build`.

## Specs

- **S1 — Import by public username.** "MAL/AniList list import — **by public username** (AniList GraphQL + MAL API client id), idempotent into `user_anime_list`; no provider OAuth." (Fase 2 plan, 2026-10-24). Endpoint `POST /api/user/lists/import`, body `{ provider: 'anilist' | 'mal', username }`, authenticated session required; the import writes only to the caller's own list.
- **S2 — Conflict policy.** User decision 2026-12-09: "El más reciente" — "Compara updatedAt local vs updatedAt remoto (MAL y AniList lo exponen); se queda el más nuevo. Reimportar es idempotente." The stored `updated_at` takes the remote value so a re-import of an unchanged list changes nothing. `is_favorite` is never touched by an import.
- **S3 — Episodes watched.** User decision 2026-12-09: "Sí, nueva columna" — "Migración aditiva: columna episodes_watched (nullable) en user_anime_list; también la acepta la API de listas existente." `GET/PUT/DELETE /api/user/lists` expose and accept `episodesWatched` (integer ≥ 0, nullable, optional; omitted keeps the stored value).
- **S4 — Execution.** User decision 2026-12-09: "Síncrona con tope" — "POST responde con el resumen (importados, actualizados, omitidos, sin match). Tope ~5000 entradas, rate limit por usuario. AniList trae todo en 1 query; MAL pagina de a 1000." Response summary: `fetched`, `created`, `updated`, `skipped`, `unmatched`, `truncated`.
- **S5 — Provider configuration.** MAL needs a client id: optional env `MAL_CLIENT_ID`; without it `provider: 'mal'` answers `404 PROVIDER_NOT_CONFIGURED` (same contract as Google sign-in). AniList needs no credential.

Assumptions (agent, not user-stated):

- A1: over the cap, the 5000 most recently updated entries are imported and `truncated: true` is reported (no hard rejection).
- A2: unknown or private remote list → `404 IMPORT_USER_NOT_FOUND`; upstream timeout/429/5xx → `503 EXTERNAL_API_ERROR` with `Retry-After`.
- A3: rate limit `rl:import:<ip>` 5/min on `POST /api/user/lists/import` (middleware is IP-keyed, like uploads).
- A4: status map — AniList `CURRENT`/`REPEATING`→`watching`, `COMPLETED`→`completed`, `PLANNING`→`plan_to_watch`, `PAUSED`→`on_hold`, `DROPPED`→`dropped`; MAL statuses map 1:1. Score `0` → `null`; scores in (0, 1) clamp to `1`. Entries without a MAL id or absent from the catalog count as `unmatched`.

## Tasks

| ID  | Specs      | Route                                                     | Status      | Commit    |
| --- | ---------- | --------------------------------------------------------- | ----------- | --------- |
| T1  | S3         | inline (before model-routing rule)                        | done        | `d2ff9f5` |
| T2  | S1, S5     | delegated (sonnet writer)                                 | done        | `ad3dcf0` |
| T3  | S1, S2, S4 | delegated (sonnet writer, parallel to T2, `types.ts` API) | done        | `80b809b` |

Risk: T1 item 1 (additive migration) → own commit. T3 item 3 adds an endpoint only (not a break).

## Log

- L1 (2026-12-09, user): "Listo vamos a continuar con el backend de la app para completar el roadmap que es lo siguiente a construir"
- L2 (2026-12-09): next roadmap backend item = Fase 2 change 3/3 (MAL/AniList import). User answered conflicts = newest wins, episodes = new column, execution = synchronous with cap.
- L3 (2026-12-09, user): "continua pero tene en cuenta las nuevas reglas y metodologia de trabajo" — applies `~/.claude/CLAUDE.md` Model routing: the orchestrator writes no code; T2/T3 go to parallel `sonnet` writers; reviewers afterwards (change > 50 lines, high-risk items 1/3). No `todo` tool in this runtime: `## Tasks` is the projection. Releases are automatic on merge (no manual bump).
- L4 (2026-12-09): T1 doubt pass — omitted `episodesWatched` keeps the stored value (repository `set` test), GET/PUT/DELETE envelopes carry it, migration 0019 is additive only. T2 groundwork on disk before the rule (uncommitted): `IMPORT_USER_NOT_FOUND` code + 404 mapping, `src/domains/user/errors/list-import-errors.ts`, constants in `src/domains/user/constants.ts`, `src/domains/user/services/list-import/{types,helpers}.ts`, RED client tests.
- L5 (2026-12-09): T2/T3 writers done (T2 spot check 23/23). Gate: check (only doc table, fixed), check:types, test 2220 passed, build OK; integration skipped (no local Postgres). Reviews: 1 blocker (trailing-slash bypass of `rl:import`), advisories accepted — per-user bucket (S4 quotes "rate limit por usuario"), summary fields sum to `fetched`, `addedAt` = import time, invalid dates → 503, untrusted MAL `paging.next` throws + `redirect: 'error'`, 25 s overall deadline, AniList dedupe keeps newest, constants out of logic files, test gaps. Rejected: MAL 403 split (private list is 403), repository-level dedupe guard, auth-before-validation order (matches existing routes). One correction batch delegated.
- L6 (2026-12-09): correction batch done; parent spot check 83/83 list-import/route/rate-limit tests, `bun run check` clean. User chose delivery "Un solo PR" (commits per unit on `feat/list-import`). T2 committed `ad3dcf0`; T3 is the following commit on the branch. Open: integration spec `list-import.integration.test.ts` not run (no local Postgres); three test files exceed 150 lines (`rate-limit.test.ts` 171, `user-lists-route.test.ts` 164, `list-import-route.test.ts` 156); UI pending.
- L7 (2026-12-09): RDD. Assess over `1a3bd31..80b809b` returned `under_budget`; the parent escalated it to item 1 (migration plus bulk user-data writes) → `high_risk`. The whole range stopped with `lens_context_budget_exceeded` (the Drizzle snapshot is ~5k lines), so it was reviewed per commit, each with user consent "Revisar este cambio": T3 `80b809b` (lineage `review-a0607351e9954cb2`: risk, resilience, reliability) approved and acknowledged; T2 `ad3dcf0` (lineage `review-bd655f89ca66aa9d`: risk, resilience, reliability, temporary worktree) approved and acknowledged; T1 `d2ff9f5` (lineage `review-d90a2f16210da26c`: risk, reliability, temporary worktree) approved and acknowledged. Delivery (push/PR) is the user's decision.
