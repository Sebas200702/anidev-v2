# anime/advanced-search Specification

## Purpose

Extends anime catalog search with data-backed filters (`season`, score range),
configurable sort, indexed free-text relevance, a parental-control floor modeled
as a coarse cache-key variant, and per-user search history — all on Stage-1 stock
Postgres, with the query layer swappable for later BM25/vector stages.

## Requirements

### Requirement: Extended, data-backed catalog filters

The system MUST let `GET /api/anime` filter by `season` (equality on the anime
season), by a score range (`scoreMin` / `scoreMax`, each 0–10) and by an
inclusive release-year range (`yearFrom` / `yearTo`, same bounds as `year`,
either end optional). Existing filters (`genre`, `status`, `rating`, `type`,
`year`, `query`, `page`, `limit`) MUST keep working unchanged. Invalid values
(e.g. `scoreMin > scoreMax` or `yearFrom > yearTo`) MUST be rejected at the
request boundary.

#### Scenario: Filter by season and score range

- **WHEN** a client requests `GET /api/anime?season=spring&scoreMin=7&scoreMax=9`
- **THEN** the response contains only anime whose season matches and whose score
  is within `[7, 9]`, in the standard paginated envelope

#### Scenario: Invalid score range

- **WHEN** a client requests a score range where `scoreMin > scoreMax`
- **THEN** the system responds `400 VALIDATION_ERROR` and does not run a query

#### Scenario: Filter by an era

- **WHEN** a client requests `GET /api/anime?yearFrom=2013&yearTo=2019`
- **THEN** the response contains only anime whose `year` is within
  `[2013, 2019]`; with only `yearFrom=2020` every anime from 2020 on matches

#### Scenario: Invalid year range

- **WHEN** a client requests `yearFrom` greater than `yearTo`
- **THEN** the system responds `400 VALIDATION_ERROR` and does not run a query

#### Scenario: Backward compatibility

- **WHEN** a client requests `GET /api/anime` with only the pre-existing params
- **THEN** the response **shape** and the behavior of those filters are unchanged
  from before this change — with the sole exception that the new parental-control
  **safe** floor now applies to anonymous and non-opted-in callers (see the
  parental-control requirement)

### Requirement: Configurable sort over a whitelist

The system MUST accept `sort` from the exact whitelist `{ score, year, title,
popularity, relevance }` (default `score`) and `order` from `{ asc, desc }` (default `desc`).
`order` supplied without `sort` MUST use the default sort. Values outside either
whitelist MUST be rejected. `relevance` MUST be valid only when `query` is present
and **non-empty after trimming whitespace**. Every sort MUST append a unique
secondary key (`malId`) so paginated results are deterministic across adjacent
pages. Raw sort input MUST NOT be interpolated into SQL. `popularity` orders by
the anime's MyAnimeList `members` count (honouring `order`, unknown last).

#### Scenario: Sort by score descending

- **WHEN** a client requests `GET /api/anime?sort=score&order=desc`
- **THEN** results are ordered by score, highest first

#### Scenario: Sort by popularity

- **WHEN** a client requests `GET /api/anime?sort=popularity`
- **THEN** results are ordered by `members`, most popular first, ties broken by
  `malId`

#### Scenario: Relevance sort without a usable query

- **WHEN** a client requests `sort=relevance` with no `query`, or a
  whitespace-only `query`
- **THEN** the system responds `400 VALIDATION_ERROR`

#### Scenario: Unknown sort field

- **WHEN** a client requests a `sort` value outside the whitelist
- **THEN** the system responds `400 VALIDATION_ERROR`

#### Scenario: Deterministic pagination

- **WHEN** a client pages through the same sorted search via `LIMIT`/`OFFSET`
- **THEN** adjacent pages neither duplicate nor skip rows (ties broken by `malId`)

### Requirement: Indexed free-text relevance (Stage 1)

The system MUST match the free-text `query` against anime titles (and synonyms)
using an indexed `pg_trgm` / `tsvector` match instead of an unindexed `ILIKE`
scan. The API contract for `query` MUST remain unchanged so later ranking stages
(BM25/vector) can replace the implementation without an API change.

#### Scenario: Free-text query returns ranked matches

- **WHEN** a client searches `GET /api/anime?query=cowboy`
- **THEN** matching anime are returned ranked by match closeness across every
  title (see `search/relevance`), using the index for the match

### Requirement: Parental-control floor as a cache variant

The system MUST exclude adult-rated anime by default (the `safe` variant) for
anonymous callers and authenticated users who have not opted in. Adult-rated
anime MUST be included only for an authenticated user whose preference opts in
(the `full` variant). Resolution MUST be **fail-closed**: if the opt-in
preference or the adult-ratings configuration cannot be read, the system MUST use
`safe` and MUST NOT select `full`. The parental variant MUST be a coarse
cache-key dimension (`safe` / `full`) and MUST NOT be keyed by user id.

The `safe` floor MUST hide an anime when ANY of these holds: its rating is
`Rx - Hentai` (`ADULT_RATINGS`); it has the genre `Hentai` (`ADULT_GENRES`),
whatever its rating; or its rating is NULL and it has the genre `Erotica`
(`ADULT_GENRES_WHEN_UNRATED`). A rated title with genre `Erotica` (for example
`R+`) stays visible. The rule lives in one SQL helper
(`safeAnimeFloor`, `src/domains/anime/repositories/parental-floor`) reused by
every enforcement point: anime list/search, title match, related works,
carousel, anime detail lookup, music, and character/person/producer credits.
The `full` variant is unchanged.

> Note: no parental opt-in field exists on `profile` yet, so this change ships
> `safe`-only (fail-closed); enabling `full` requires a prerequisite migration.

#### Scenario: Anonymous caller gets the safe catalog

- **WHEN** an anonymous client searches the catalog
- **THEN** adult-rated anime are excluded from results

#### Scenario: Genre-flagged anime is hidden in safe

- **WHEN** an anonymous client lists anime and one has genre `Hentai` with a non-`Rx` rating, or a NULL rating and genre `Erotica`
- **THEN** that anime is excluded from the `safe` result and included in `full`

#### Scenario: Opted-in authenticated user sees full catalog

- **WHEN** an authenticated user who opted in searches the catalog
- **THEN** adult-rated anime are included

#### Scenario: Cache is not per-user

- **WHEN** two different users produce the same filters and parental variant
- **THEN** they resolve to the same cache entry (at most two variants per filter set)

### Requirement: Per-user search history

The system MUST record an authenticated user's executed searches (query + filters)
on a best-effort basis, and MUST expose authenticated, owner-only endpoints to
read recent searches and to clear them. Anonymous searches MUST NOT be persisted.
A failure to record history MUST NOT fail the search request. History responses
MUST NOT be cached (`private, no-store`).

**HTTP contract:** history endpoints MUST use the same response envelope/wrapper
as the anime API route. A read entry MUST expose `{ id, query, filters, createdAt }`,
ordered **newest-first**, bounded by a `limit` (default 20, max 100); an empty
history MUST return an empty list (`200`), not an error. Clear MUST return a
success envelope reporting the number of rows removed. Unauthenticated access MUST
return the standard `401` authentication-error envelope and touch no data.

#### Scenario: Search is recorded for an authenticated user

- **WHEN** an authenticated user runs a search
- **THEN** the search (query + filters) is stored against their user id

#### Scenario: Anonymous search is not recorded

- **WHEN** an anonymous client runs a search
- **THEN** no history row is written

#### Scenario: History write failure does not break search

- **WHEN** recording the history row fails
- **THEN** the search still returns its results successfully

#### Scenario: Owner reads and clears history

- **WHEN** an authenticated user calls read, then clear, on their search history
- **THEN** read returns their recent searches and clear deletes only their rows

#### Scenario: Unauthenticated history access

- **WHEN** an anonymous client calls the search-history read or clear endpoint
- **THEN** the system responds with an authentication error and touches no data

### Amended 2026-10-15 (`platform-audit-and-stabilization`)

### Requirement: Indexed free-text relevance (Stage 1)

The system MUST match the free-text `query` against `anime.title`, `anime.title_english`, `anime.title_japanese`, and `anime_title_synonym.title` using indexed `pg_trgm` matching, and `animeListService.getAnimeList` MUST execute `getAnimeList` and `getAnimeListCount` concurrently via `Promise.all`.

#### Scenario: Free-text query returns ranked matches

- **WHEN** a client searches `GET /api/anime?query=cowboy`
- **THEN** matching anime are returned ranked by text relevance, using the index

#### Scenario: Free-text search matches a title synonym

- **WHEN** a client requests `GET /api/anime?query=Oregairu` where `"Oregairu"` exists only in `anime_title_synonym`
- **THEN** the parent anime is returned in the paginated results

#### Scenario: List and count queries run concurrently on cache miss

- **WHEN** `animeListService.getAnimeList` computes a cache miss
- **THEN** it invokes `animeListRepository.getAnimeList` and `animeListRepository.getAnimeListCount` in parallel with `Promise.all`

## ADDED Requirements

### Requirement: Pagination inputs are bounded

List endpoints (`/api/anime`, `/api/music`) MUST bound the `page` parameter (maximum consistent with the catalog size, e.g. `10_000`) in addition to the existing `limit` bounds, rejecting out-of-range values with `400 VALIDATION_ERROR` instead of issuing arbitrarily deep `OFFSET` scans.

#### Scenario: Absurdly deep page is rejected

- **WHEN** a client requests `GET /api/anime?page=100000000`
- **THEN** the request fails validation with `400` and the database is never queried with a huge offset
