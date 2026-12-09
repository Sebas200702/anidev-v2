# user/list-import Specification

## Purpose

Lets an authenticated user import their public MyAnimeList or AniList anime list, by public username (no provider OAuth), into `user_anime_list`, idempotently. Roadmap Fase 2, change 3/3.

## Requirements

### Requirement: Import by public username

The system MUST expose `POST /api/user/lists/import` with body `{ provider: 'anilist' | 'mal', username }` (strict body; `username` trimmed, 2-20 characters of letters, digits, `_` or `-`). It requires an authenticated session and MUST write only to the caller's own list.

#### Scenario: Successful import

- **WHEN** an authenticated user sends `POST /api/user/lists/import` with `{ provider: 'anilist', username: 'someone' }`
- **THEN** the system upserts the matched entries into the caller's `user_anime_list` and responds `200` with `{ provider, username, fetched, created, updated, skipped, unmatched, truncated }` and `Cache-Control: private, no-store`

#### Scenario: Invalid body

- **WHEN** the provider is unknown, the username is malformed, or the body has extra fields
- **THEN** the system responds `400 VALIDATION_ERROR` and fetches nothing

#### Scenario: Unauthenticated import is rejected

- **WHEN** an anonymous client sends `POST /api/user/lists/import`
- **THEN** the system responds `401 AUTH_REQUIRED` and modifies no data

### Requirement: Conflict policy — the newest entry wins

The system MUST compare the stored `updated_at` with the remote `updatedAt` and keep the newer one: "El más reciente" — "Compara updatedAt local vs updatedAt remoto (MAL y AniList lo exponen); se queda el más nuevo. Reimportar es idempotente." The stored `updated_at` takes the remote value, `is_favorite` is never touched by an import, and `added_at` (when the entry joined AniDev) is left to its `now()` default on insert and never overwritten. An AniList entry with no timestamp (`updatedAt` null or `0`) counts as the oldest possible (epoch), so it only fills entries missing locally; a MAL entry with an unparseable `updated_at` fails the import with `503 EXTERNAL_API_ERROR`. Duplicates of one media on AniList (custom lists) keep the newest by `updatedAt`.

#### Scenario: Remote entry is newer

- **WHEN** the remote entry's `updatedAt` is later than the stored `updated_at`
- **THEN** `status`, `score`, `episodes_watched` and `updated_at` are overwritten (counted in `updated`) and `is_favorite` is preserved

#### Scenario: Remote entry is older or equal

- **WHEN** the remote entry's `updatedAt` is not later than the stored one
- **THEN** the row is left unchanged and counted in `skipped`

#### Scenario: Re-import of an unchanged list

- **WHEN** the same list is imported twice with no remote changes
- **THEN** the second run reports `created: 0`, `updated: 0` and changes no row

### Requirement: Synchronous execution with a cap

The system MUST answer synchronously with the summary ("importados, actualizados, omitidos, sin match"). The cap is 5000 entries and the endpoint is rate limited per IP (`rl:import:<ip>` in the middleware, also for the trailing-slash path) and per user (`rl:import:user:<userId>` in the route), 5 per minute each ("rate limit por usuario"). One import shares a 25 s deadline across all provider requests, and provider redirects are refused; a MAL `paging.next` outside the MAL origin fails with `503 EXTERNAL_API_ERROR`.

#### Scenario: List over the cap

- **WHEN** the provider list has more than 5000 entries
- **THEN** the 5000 most recently updated entries are imported and the summary reports `truncated: true`

#### Scenario: Entries without a catalog match

- **WHEN** an entry has no MAL id or its MAL id is absent from the catalog
- **THEN** it is not written and counts as `unmatched`; `skipped` is `fetched - unmatched - created - updated`, so entries older than stored and duplicates collapsed on the way in count as `skipped` and `created + updated + skipped + unmatched = fetched`

#### Scenario: Rate limit exceeded

- **WHEN** an IP, or one authenticated user, sends more than 5 imports in a minute
- **THEN** the system responds `429 RATE_LIMITED` with `Retry-After` and does not call the provider

### Requirement: Provider configuration and failures

AniList needs no credential. MAL needs a client id: optional env `MAL_CLIENT_ID`; without it `provider: 'mal'` answers `404 PROVIDER_NOT_CONFIGURED` before any network call (same contract as Google sign-in). Status mapping: AniList `CURRENT`/`REPEATING` → `watching`, `COMPLETED` → `completed`, `PLANNING` → `plan_to_watch`, `PAUSED` → `on_hold`, `DROPPED` → `dropped`; MAL statuses map 1:1. Score `0` → `null`; scores in (0, 1) clamp to `1`.

#### Scenario: MAL without client id

- **WHEN** `MAL_CLIENT_ID` is unset and the provider is `mal`
- **THEN** the system responds `404 PROVIDER_NOT_CONFIGURED`

#### Scenario: Unknown or private list

- **WHEN** the provider has no public list for the username
- **THEN** the system responds `404 IMPORT_USER_NOT_FOUND`

#### Scenario: Provider unavailable

- **WHEN** the provider times out, throttles or answers 5xx
- **THEN** the system responds `503 EXTERNAL_API_ERROR` with `Retry-After`
